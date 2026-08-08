/*
 * SPDX-FileCopyrightText: 2025 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { ESPRMBase } from "./ESPRMBase";
import { rainmaker } from "./proto/esp_rmaker_user_mapping";
import { ClaimingProtoHelper } from "./proto/esp_rmaker_claim";

import {
  ESPDeviceInterface,
  ESPProvisionAdapterInterface,
  ESPProvisionStatus,
  ESPProvResponse,
  ESPProvResponseStatus,
  ESPConnectStatus,
  ESPWifiList,
  ESPClaimStatus,
  ESPClaimProgressCallback,
} from "./types/provision";

import { ESPRMStorage } from "./services/ESPRMStorage/ESPRMStorage";
import {
  base64ToUint8Array,
  uint8ArrayToBase64,
} from "./services/ESPRMHelpers/TransformEncoding";
import { ChallengeResponseHelper } from "./services/ESPRMHelpers/ChallengeResponseHelper";
import { generateUUIDv4 } from "./services/ESPRMHelpers/GenerateUUID";
import {
  Endpoint,
  ProvErrorCodes,
  ProvisionType,
  ESPProvProgressMessages,
  StorageKeys,
  StatusMessage,
  ClaimProgressMessages,
  ClaimErrorCodes,
  ClaimCapabilities,
} from "./utils/constants";
import { ESPProvError } from "./utils/error/Error";
import { ESPClaimError } from "./utils/error/ESPClaimError";
import { NodeMappingHelper } from "./services/ESPRMHelpers/NodeMappingHelper";
import { ESPRMUser } from "./ESPRMUser";
import { NodeTimeZoneSetupService } from "./services/ESPRMHelpers/NodeTimeZoneSetupService";
import { ESPAPIResponse } from "./types/output";
import { ClaimingHelper } from "./services/ESPRMHelpers/ClaimingHelper";

class ESPDevice {
  ESPProvisionAdapter: ESPProvisionAdapterInterface =
    ESPRMBase.ESPProvisionAdapter;
  name;
  transport;
  security;
  connected?: boolean;
  username?: string;
  versionInfo?: { [key: string]: any }[];
  capabilities?: string[];
  advertisementData?: { [key: string]: any }[];

  /**
   * What a completed association produced, kept so `retryNetworkCredentials`
   * can resume the flow instead of repeating it. Set once the association step
   * succeeds; `undefined` until then.
   */
  private provisionResumeState?:
    | {
        flow: typeof ProvisionType.MQTT;
        nodeID: string;
        secretKey: string;
        groupId?: string;
      }
    | { flow: typeof ProvisionType.CHAL_RESP; nodeId: string };

  constructor(deviceConfig: ESPDeviceInterface) {
    this.name = deviceConfig.name;
    this.transport = deviceConfig.transport;
    this.security = deviceConfig.security;
    this.connected = deviceConfig.connected;
    this.username = deviceConfig.username;
    this.versionInfo = deviceConfig.versionInfo;
    this.capabilities = deviceConfig.capabilities;
    this.advertisementData = deviceConfig.advertisementData;
  }

  /**
   * Connects to the device.
   * @returns A promise that resolves to the provisioning response.
   */
  async connect(): Promise<ESPConnectStatus> {
    const response = await this.ESPProvisionAdapter.connect(this.name);
    return response;
  }

  /**
   * Disconnect the device.
   */
  async disconnect(): Promise<void> {
    await this.ESPProvisionAdapter.disconnect(this.name);
  }

  /**
   * Gets the capabilities of the device.
   * @returns A promise that resolves to an array of capabilities.
   */
  async getDeviceCapabilities(): Promise<string[]> {
    const response = await this.ESPProvisionAdapter.getDeviceCapabilities(
      this.name
    );
    return response;
  }

  /**
   * Gets the version info of the device.
   * @returns A promise that resolves to an object containing version info.
   */
  async getDeviceVersionInfo(): Promise<{ [key: string]: any }> {
    const response = await this.ESPProvisionAdapter.getDeviceVersionInfo(
      this.name
    );
    return response;
  }

  /**
   * Starts the assisted claiming process.
   * This method handles the complete claiming flow:
   * 1. Send ClaimStart to device
   * 2. Get device info and send to cloud
   * 3. Send ClaimInit with cloud response to device
   * 4. Get CSR from device
   * 5. Send CSR to cloud for verification
   * 6. Send certificate to device
   *
   * @param onProgress - Callback for progress updates
   * @param claimCapability - Optional claim capability string. Pass ClaimCapabilities.CAMERA_CLAIM for camera devices to add video streaming node_policies.
   * @returns Promise that resolves when claiming is complete
   * @throws Error if claiming fails at any step
   */
  async startAssistedClaiming(
    onProgress?: ESPClaimProgressCallback,
    claimCapability?: ClaimCapabilities
  ): Promise<void> {
    // Default callback if none provided
    const progressCallback: ESPClaimProgressCallback = onProgress || (() => {});

    let isClaimingAborted = false;

    try {
      // Step 1: Send ClaimStart request to device
      progressCallback({
        status: ESPClaimStatus.inProgress,
        message: ClaimProgressMessages.CLAIM_STARTING,
      });

      const claimStartPayload = ClaimingProtoHelper.createClaimStartRequest();
      const claimStartBase64 = uint8ArrayToBase64(claimStartPayload);

      const claimStartResponse = await this.sendData(
        Endpoint.RM_CLAIM,
        claimStartBase64
      );

      progressCallback({
        status: ESPClaimStatus.inProgress,
        message: ClaimProgressMessages.CLAIM_START_SENT,
      });

      // Parse the response
      const claimStartData = base64ToUint8Array(claimStartResponse);

      const claimStartParsed =
        ClaimingProtoHelper.parseClaimResponse(claimStartData);

      if (!ClaimingProtoHelper.isSuccess(claimStartParsed)) {
        throw new ESPClaimError(ClaimErrorCodes.CLAIM_START_FAILED);
      }

      // Extract device info from response
      const deviceInfo =
        ClaimingProtoHelper.extractPayloadString(claimStartParsed);
      if (!deviceInfo) {
        throw new ESPClaimError(ClaimErrorCodes.CLAIM_START_FAILED);
      }

      progressCallback({
        status: ESPClaimStatus.inProgress,
        message: ClaimProgressMessages.DEVICE_INFO_RECEIVED,
      });

      // Step 2: Send device info to cloud
      progressCallback({
        status: ESPClaimStatus.inProgress,
        message: ClaimProgressMessages.CLAIM_INIT_API,
      });

      let deviceInfoJson: any;
      try {
        deviceInfoJson = JSON.parse(deviceInfo);
      } catch {
        deviceInfoJson = { data: deviceInfo };
      }

      const cloudInitResponse =
        await ClaimingHelper.initiateClaim(deviceInfoJson);

      // Step 3: Send ClaimInit with cloud response to device
      const claimInitPayload =
        ClaimingProtoHelper.createClaimInitRequest(cloudInitResponse);
      const claimInitBase64 = uint8ArrayToBase64(claimInitPayload);

      const claimInitResponse = await this.sendData(
        Endpoint.RM_CLAIM,
        claimInitBase64
      );

      progressCallback({
        status: ESPClaimStatus.inProgress,
        message: ClaimProgressMessages.CLAIM_INIT_SENT,
      });

      // Step 4: Get CSR from device (may require multiple requests)
      progressCallback({
        status: ESPClaimStatus.inProgress,
        message: ClaimProgressMessages.CSR_RETRIEVING,
      });

      let csrData = "";
      let csrComplete = false;
      let currentResponse = claimInitResponse;
      let deviceChunkSize = 0; // Capture the chunk size from device's response

      while (!csrComplete && !isClaimingAborted) {
        const responseData = base64ToUint8Array(currentResponse);
        const parsedResponse =
          ClaimingProtoHelper.parseClaimResponse(responseData);

        if (!ClaimingProtoHelper.isSuccess(parsedResponse)) {
          throw new ESPClaimError(ClaimErrorCodes.CSR_RETRIEVAL_FAILED);
        }

        const chunk = ClaimingProtoHelper.extractPayloadString(parsedResponse);
        const offset = ClaimingProtoHelper.getOffset(parsedResponse);
        const totalLen = ClaimingProtoHelper.getTotalLen(parsedResponse);

        // Capture chunk size from first response (like Android does)
        if (offset === 0) {
          csrData = chunk;
          deviceChunkSize = chunk.length;
        } else {
          csrData += chunk;
        }

        if (csrData.length >= totalLen) {
          csrComplete = true;
        } else {
          // Request more data
          const continuePayload =
            ClaimingProtoHelper.createClaimInitContinueRequest();
          const continueBase64 = uint8ArrayToBase64(continuePayload);
          currentResponse = await this.sendData(
            Endpoint.RM_CLAIM,
            continueBase64
          );
        }
      }

      if (isClaimingAborted) {
        throw new ESPClaimError(ClaimErrorCodes.CLAIM_ABORTED);
      }

      progressCallback({
        status: ESPClaimStatus.inProgress,
        message: ClaimProgressMessages.CSR_RECEIVED,
      });

      // Step 5: Send CSR to cloud for verification
      progressCallback({
        status: ESPClaimStatus.inProgress,
        message: ClaimProgressMessages.CLAIM_VERIFY_API,
      });

      let csrJson: any;
      try {
        csrJson = JSON.parse(csrData);
      } catch {
        csrJson = { csr: csrData };
      }

      const certificateData = await ClaimingHelper.verifyClaim(
        csrJson,
        claimCapability
      );

      progressCallback({
        status: ESPClaimStatus.inProgress,
        message: ClaimProgressMessages.CERTIFICATE_RECEIVED,
      });

      // Step 6: Send certificate to device (chunked)
      progressCallback({
        status: ESPClaimStatus.inProgress,
        message: ClaimProgressMessages.CERTIFICATE_SENDING,
      });

      // Use the chunk size from device's CSR response (like Android does)
      // Fall back to 200 if not captured (conservative default)
      const chunkSize = deviceChunkSize > 0 ? deviceChunkSize : 200;
      let offset = 0;

      while (offset < certificateData.length && !isClaimingAborted) {
        const verifyPayload = ClaimingProtoHelper.createClaimVerifyRequest(
          certificateData,
          offset,
          chunkSize
        );
        const verifyBase64 = uint8ArrayToBase64(verifyPayload);

        const verifyResponse = await this.sendData(
          Endpoint.RM_CLAIM,
          verifyBase64
        );

        // Parse response to ensure success
        const verifyData = base64ToUint8Array(verifyResponse);
        const verifyParsed = ClaimingProtoHelper.parseClaimResponse(verifyData);

        if (!ClaimingProtoHelper.isSuccess(verifyParsed)) {
          throw new ESPClaimError(ClaimErrorCodes.CERTIFICATE_SEND_FAILED);
        }

        offset += chunkSize;
      }

      if (isClaimingAborted) {
        throw new ESPClaimError(ClaimErrorCodes.CLAIM_ABORTED);
      }

      // Claiming completed successfully
      progressCallback({
        status: ESPClaimStatus.success,
        message: ClaimProgressMessages.CLAIM_SUCCESS,
      });
    } catch (error: any) {
      // Send abort command if we haven't completed
      if (!isClaimingAborted) {
        try {
          const abortPayload = ClaimingProtoHelper.createClaimAbortRequest();
          const abortBase64 = uint8ArrayToBase64(abortPayload);
          await this.sendData(Endpoint.RM_CLAIM, abortBase64);
        } catch {
          // Ignore abort errors
        }
      }

      progressCallback({
        status: ESPClaimStatus.failed,
        message: ClaimProgressMessages.CLAIM_FAILED,
        error: error.message || String(error),
      });

      throw error;
    }
  }

  /**
   * Scans for available Wi-Fi networks.
   * @returns A promise that resolves to an array of Wi-Fi networks.
   */
  async scanWifiList(): Promise<ESPWifiList[]> {
    return this.ESPProvisionAdapter.scanWifiList(this.name);
  }

  /**
   * Provisions the device with the given Wi-Fi credentials.
   * @param ssid - The SSID of the Wi-Fi network.
   * @param passphrase - The passphrase of the Wi-Fi network.
   * @param onProgress - A callback function to report progress.
   * @param groupId (optional) - The unique identifier of the group to which the node should be added.
   * @param provisionType (optional) - Provision flow type: ProvisionType.CHAL_RESP (default) or ProvisionType.MQTT.
   */
  async provision(
    ssid: string,
    passphrase: string,
    onProgress: (message: ESPProvResponse) => void,
    groupId?: string,
    provisionType: string = ProvisionType.CHAL_RESP
  ): Promise<void> {
    if (
      provisionType !== ProvisionType.CHAL_RESP &&
      provisionType !== ProvisionType.MQTT
    ) {
      throw new ESPProvError(ProvErrorCodes.INVALID_PROVISION_TYPE);
    }
    if (provisionType === ProvisionType.CHAL_RESP) {
      await this.runChallengeResponseProvisionFlow(
        ssid,
        passphrase,
        onProgress,
        groupId
      );
      return;
    }
    await this.runMQTTProvisionFlow(ssid, passphrase, onProgress, groupId);
  }

  /**
   * Runs the MQTT provisioning flow.
   * Flow: cloud_user_assoc → adapter provision → node mapping poll → timezone setup.
   */
  private async runMQTTProvisionFlow(
    ssid: string,
    passphrase: string,
    onProgress: (message: ESPProvResponse) => void,
    groupId?: string
  ): Promise<void> {
    try {
      const secretKey = generateUUIDv4();
      onProgress({
        status: ESPProvResponseStatus.onProgress,
        description: ESPProvProgressMessages.START_ASSOCIATION,
      });
      const associationConfigRequest =
        await this.createAssociationConfigRequest(secretKey);
      if (associationConfigRequest) {
        onProgress({
          status: ESPProvResponseStatus.onProgress,
          description: ESPProvProgressMessages.ASSOCIATION_CONFIG_CREATED,
        });

        onProgress({
          status: ESPProvResponseStatus.onProgress,
          description: ESPProvProgressMessages.SENDING_ASSOCIATION_CONFIG,
        });
        const responseData = await this.sendData(
          Endpoint.CLOUD_USER_ASSOCIATION,
          associationConfigRequest
        );
        onProgress({
          status: ESPProvResponseStatus.onProgress,
          description: ESPProvProgressMessages.ASSOCIATION_CONFIG_SENT,
        });

        // Fetch node ID
        const nodeID = this.processResponse(responseData, onProgress);

        // Association is done and cannot be repeated; remember what the tail
        // needs so `retryNetworkCredentials` can resume from the Wi-Fi step.
        this.provisionResumeState = {
          flow: ProvisionType.MQTT,
          nodeID,
          secretKey,
          groupId,
        };

        await this.sendNetworkCredentialsAndCompleteMQTT(
          ssid,
          passphrase,
          nodeID,
          secretKey,
          onProgress,
          groupId
        );
      }
    } catch (error) {
      throw error;
    }
  }

  /**
   * Sends Wi-Fi credentials and, on success, runs everything the MQTT flow does
   * after them: user-node mapping and time zone setup.
   *
   * Split out of {@link runMQTTProvisionFlow} so the first attempt and
   * {@link retryNetworkCredentials} share one implementation — the tail must
   * run on a retry too, and duplicating it is how it silently stops running.
   * @param ssid - Wi-Fi SSID.
   * @param passphrase - Wi-Fi password.
   * @param nodeID - Node id from the association step.
   * @param secretKey - Secret from the association step; node mapping needs it.
   * @param onProgress - Progress callback.
   * @param groupId - Optional group the node is mapped into.
   */
  private async sendNetworkCredentialsAndCompleteMQTT(
    ssid: string,
    passphrase: string,
    nodeID: string,
    secretKey: string,
    onProgress: (message: ESPProvResponse) => void,
    groupId?: string
  ): Promise<void> {
    const provisionStatus = await this.ESPProvisionAdapter.provision(
      this.name,
      ssid,
      passphrase
    );

    if (provisionStatus === ESPProvisionStatus.success) {
      onProgress({
        status: ESPProvResponseStatus.succeed,
        description: ESPProvProgressMessages.DEVICE_PROVISIONED,
      });

      // Start user node mapping
      // Retry logic for user node mapping request
      const maxRetries = 5;
      let attempt = 0;
      let nodeMappingRequestId;

      while (attempt < maxRetries) {
        try {
          nodeMappingRequestId = await NodeMappingHelper.addNodeMapping(
            nodeID,
            secretKey,
            groupId
          );
          if (nodeMappingRequestId) {
            break;
          }
        } catch (error: any) {
          if (error instanceof TypeError) {
            // This is likely a network error (e.g., no internet, server unreachable), continue retrying
            attempt++;
            await new Promise((resolve) => setTimeout(resolve, 5000)); // Wait for 5 seconds before next retry
          } else {
            // This is an API error (e.g., 404, 500)
            throw error;
          }
        }
      }


      if (!nodeMappingRequestId) {
        throw new ESPProvError(
          ProvErrorCodes.FAILED_USER_NODE_MAPPING_REQUEST_CREATION
        );
      }

      // Check user node mapping request till the timeout
      const checkNodeMappingStatus = async () => {
        try {
          // Check the status of the node mapping request
          const nodeMappingStatus =
            await NodeMappingHelper.getNodeMappingStatus(
              nodeMappingRequestId
            );

          // If the status is timed out, clear the interval and throw an error
          if (nodeMappingStatus === StatusMessage.TIMEDOUT) {
            clearInterval(intervalId);
            throw new ESPProvError(
              ProvErrorCodes.FAILED_USER_NODE_MAPPING_CLOUD_TIMEOUT
            );
          }

          // If the status is confirmed, proceed with further steps
          if (nodeMappingStatus === StatusMessage.CONFIRMED) {
            clearInterval(intervalId);
            onProgress({
              status: ESPProvResponseStatus.succeed,
              description:
                ESPProvProgressMessages.USER_NODE_MAPPING_SUCCEED,
            });

            // Fetch the user's time zone
            const userTimeZone =
              await NodeTimeZoneSetupService.getUserTimeZone();
            if (!userTimeZone) return;

            // Fetch the node configuration
            const nodeConfig =
              await NodeTimeZoneSetupService.getNodeConfig(nodeID);

            // Extract time service parameters from the node configuration
            const timeServiceParams =
              await NodeTimeZoneSetupService.extractTimeServiceFromNodeConfig(
                nodeConfig
              );
            if (!timeServiceParams) return;

            // Construct the payload for setting the node's time zone
            const timeZonePayload =
              NodeTimeZoneSetupService.constructTimeZonePayload(
                nodeID,
                timeServiceParams,
                userTimeZone
              );

            // Callback to report progress when initiating node time zone setup
            const onInitiatingNodeTimeZoneSetup = () => {
              onProgress({
                status: ESPProvResponseStatus.onProgress,
                description:
                  ESPProvProgressMessages.INITIATING_NODE_TIMEZONE_SETUP,
              });
            };

            // Wait for the node to be connected before proceeding
            const isConnected =
              await NodeTimeZoneSetupService.waitForNodeConnectivity(
                nodeID,
                onInitiatingNodeTimeZoneSetup
              );

            if (!isConnected) return;

            // Callback to report progress when setting the node's time zone
            const onSettingNodeTimeZone = () => {
              onProgress({
                status: ESPProvResponseStatus.onProgress,
                description: ESPProvProgressMessages.SETTING_NODE_TIMEZONE,
              });
            };

            // Send the time zone payload to the node and set the time zone
            const response = await NodeTimeZoneSetupService.setNodeTimeZone(
              timeZonePayload,
              onSettingNodeTimeZone
            );

            // If the time zone setup is successful, report success
            if (response.status === StatusMessage.SUCCESS) {
              onProgress({
                status: ESPProvResponseStatus.succeed,
                description:
                  ESPProvProgressMessages.NODE_TIMEZONE_SETUP_SUCCEED,
              });
            }
          }
        } catch (error) {
          // Clear the interval and rethrow the error in case of failure
          clearInterval(intervalId);
          throw error;
        }
      };

      const intervalId = setInterval(checkNodeMappingStatus, 5000);
    } else {
      throw new ESPProvError(ProvErrorCodes.FAILED_PROV);
    }
  }

  /**
   * Runs the challenge-response provisioning flow.
   * Orchestrates: Initiate Mapping → Challenge Relay → Verification → WiFi provisioning.
   */
  private async runChallengeResponseProvisionFlow(
    ssid: string,
    passphrase: string,
    onProgress: (message: ESPProvResponse) => void,
    groupId?: string
  ): Promise<void> {
    const versionInfo = await this.getDeviceVersionInfo();
    if (
      !ChallengeResponseHelper.checkChallengeResponseCapability(versionInfo)
    ) {
      throw new ESPProvError(ProvErrorCodes.CHALLENGE_RESPONSE_NOT_SUPPORTED);
    }

    const { challenge, requestId } = await this.initiateMappingAndGetChallenge(
      onProgress,
      groupId
    );

    const { nodeId, signedChallenge } =
      await this.relayChallengeAndReceiveResponse(challenge, onProgress);

    await this.verifyChallengeResponseWithCloud(
      requestId,
      nodeId,
      signedChallenge,
      groupId,
      onProgress
    );

    // Association is verified and cannot be repeated; remember the node id so
    // `retryNetworkCredentials` can resume from the Wi-Fi step.
    this.provisionResumeState = { flow: ProvisionType.CHAL_RESP, nodeId };

    await this.provisionNetworkCredentials(ssid, passphrase, onProgress);

    onProgress({
      status: ESPProvResponseStatus.succeed,
      description: nodeId ?? ESPProvProgressMessages.DEVICE_PROVISIONED,
      data: nodeId ? { nodeId } : undefined,
    });
  }

  /**
   * Workflow step 1–2: Initiate mapping with RainMaker cloud and obtain challenge.
   * Client initiates over secure session; cloud returns Request ID and cryptographic challenge.
   */
  private async initiateMappingAndGetChallenge(
    onProgress: (message: ESPProvResponse) => void,
    groupId?: string
  ): Promise<{ challenge: string; requestId: string }> {
    onProgress({
      status: ESPProvResponseStatus.onProgress,
      description: ESPProvProgressMessages.INITIATING_NODE_ASSOCIATION,
    });

    const mappingResponse = await this.initiateUserNodeMapping(
      groupId ? { group_id: groupId } : {}
    );
    const challenge = mappingResponse?.challenge;
    const requestId = mappingResponse?.request_id;

    if (!challenge || !requestId) {
      throw new ESPProvError(ProvErrorCodes.INVALID_MAPPING_RESPONSE);
    }

    return { challenge, requestId };
  }

  /**
   * Workflow step 3–4: Send challenge to node via BLE and receive signed response.
   * Client relays challenge to node; node returns challenge-response and Node ID.
   */
  private async relayChallengeAndReceiveResponse(
    challenge: string,
    onProgress: (message: ESPProvResponse) => void
  ): Promise<{ nodeId: string; signedChallenge: string }> {
    onProgress({
      status: ESPProvResponseStatus.onProgress,
      description: ESPProvProgressMessages.SENDING_CHALLENGE_TO_DEVICE,
    });

    const challengePayload =
      ChallengeResponseHelper.createChallengeRequest(challenge);
    const base64Payload = uint8ArrayToBase64(challengePayload);
    const responseStr = await this.sendData(
      Endpoint.CHALLENGE_RESPONSE,
      base64Payload
    );

    const responseBytes = base64ToUint8Array(responseStr);
    const deviceResponse =
      ChallengeResponseHelper.parseAndValidateDeviceResponse(responseBytes);

    if (!deviceResponse.success) {
      throw new ESPProvError(ProvErrorCodes.INVALID_CHALLENGE_RESPONSE_FORMAT);
    }

    const { nodeId, signedChallenge } = deviceResponse;
    return { nodeId: nodeId!, signedChallenge: signedChallenge! };
  }

  /**
   * Workflow step 5–6: Forward Node ID and challenge-response to cloud for verification.
   * Cloud verifies and returns mapping status (Success/Fail).
   */
  private async verifyChallengeResponseWithCloud(
    requestId: string,
    nodeId: string,
    signedChallenge: string,
    groupId: string | undefined,
    onProgress: (message: ESPProvResponse) => void
  ): Promise<void> {
    onProgress({
      status: ESPProvResponseStatus.onProgress,
      description: ESPProvProgressMessages.VERIFYING_NODE_ASSOCIATION,
    });

    const verifyBody: Record<string, any> = {
      request_id: requestId,
      challenge_response: signedChallenge,
      node_id: nodeId,
    };
    if (groupId) {
      verifyBody.group_id = groupId;
    }
    const verificationResponse = await this.verifyUserNodeMapping(verifyBody);

    if (
      !verificationResponse ||
      verificationResponse.status !== StatusMessage.SUCCESS
    ) {
      throw new ESPProvError(ProvErrorCodes.VERIFY_NODE_MAPPING_FAILED);
    }
  }

  /**
   * Sets network credentials on the device via the provision adapter (WiFi provisioning).
   */
  private async provisionNetworkCredentials(
    ssid: string,
    passphrase: string,
    onProgress: (message: ESPProvResponse) => void
  ): Promise<void> {
    onProgress({
      status: ESPProvResponseStatus.onProgress,
      description: ESPProvProgressMessages.SETTING_NETWORK_CREDENTIALS,
    });

    const provStatus = await this.ESPProvisionAdapter.provision(
      this.name,
      ssid,
      passphrase
    );
    if (provStatus !== ESPProvisionStatus.success) {
      throw new ESPProvError(ProvErrorCodes.SET_NETWORK_CREDENTIALS_FAILED);
    }
  }

  /**
   * Sets the proof of possession for the device.
   * @param proofOfPossession - The proof of possession string.
   * @returns A promise that resolves to a boolean indicating whether the proof of possession was successfully set.
   */
  async setProofOfPossession(proofOfPossession: string): Promise<boolean> {
    return this.ESPProvisionAdapter.setProofOfPossession(
      this.name,
      proofOfPossession
    );
  }

  /**
   * Sends data to the device.
   * @param endPoint - The endpoint to send data to.
   * @param data - The data to send.
   * @returns A promise that resolves to the response data.
   */
  async sendData(endPoint: string, data: string): Promise<string> {
    const returnData = await this.ESPProvisionAdapter.sendData(
      this.name,
      endPoint,
      data
    );
    return returnData;
  }

  /**
   * Initialize session with the device.
   * @returns A promise that resolves to a boolean indicating whether the session was successfully initialized.
   */
  async initializeSession(): Promise<boolean> {
    const isSessionInitialized =
      await this.ESPProvisionAdapter.initializeSession(this.name);
    return isSessionInitialized;
  }

  /**
   * Creates an association configuration request.
   * @param secretKey - The secret key for the association.
   * @returns A promise that resolves to the request string.
   */
  private async createAssociationConfigRequest(
    secretKey: string
  ): Promise<string> {
    try {
      const idToken = await ESPRMStorage.getItem(StorageKeys.IDTOKEN);
      if (!idToken) {
        throw new ESPProvError(ProvErrorCodes.MISSING_ID_TOKEN);
      }

      const configRequest = new rainmaker.CmdSetUserMapping();
      configRequest.SecretKey = secretKey;
      configRequest.UserID = ESPRMUser.userId;

      const payload = new rainmaker.RMakerConfigPayload();
      payload.msg = rainmaker.RMakerConfigMsgType.TypeCmdSetUserMapping;
      payload.cmd_set_user_mapping = configRequest;
      const serializedPayload = payload.serialize();
      return uint8ArrayToBase64(serializedPayload);
    } catch (error) {
      throw error;
    }
  }

  /**
   * Processes the response data from the device.
   * @param responseData - The response data from the device.
   * @param onProgress - A callback function to report progress.
   * @returns The node ID extracted from the response data.
   */
  private processResponse(
    responseData: string,
    onProgress: (message: ESPProvResponse) => void
  ): string {
    let nodeId: string | null | undefined;

    try {
      onProgress({
        status: ESPProvResponseStatus.onProgress,
        description: ESPProvProgressMessages.DECODING_RESPONSE_DATA,
      });
      const encodedResponseData = base64ToUint8Array(responseData);
      const response =
        rainmaker.RMakerConfigPayload.deserialize(encodedResponseData);
      if (
        response.resp_set_user_mapping?.Status ===
        rainmaker.RMakerConfigStatus.Success
      ) {
        nodeId = response.resp_set_user_mapping.NodeId;

        if (!nodeId) {
          throw new ESPProvError(ProvErrorCodes.MISSING_NODE_ID);
        }

        onProgress({
          status: ESPProvResponseStatus.onProgress,
          description: ESPProvProgressMessages.DECODED_NODE_ID,
          data: { nodeId },
        });
      } else {
        throw new ESPProvError(ProvErrorCodes.FAILED_USER_DEVICE_ASSOCIATION);
      }
    } catch (error) {
      throw error; // Re-throwing the error for further handling if needed
    }

    return nodeId; // Now guaranteed to be a valid string
  }

  /**
   * Initiates a user node mapping request.
   * @param requestBody - The request body for the user node mapping.
   * @returns A promise that resolves to the response from the API.
   */
  async initiateUserNodeMapping(
    requestBody: Record<string, any> = {}
  ): Promise<any> {
    return await NodeMappingHelper.initiateUserNodeMapping(requestBody);
  }

  /**
   * Verifies the mapping between a user and a node.
   * @param requestBody - The request body for the user node mapping verification.
   * @returns A promise that resolves to the response from the API.
   */
  async verifyUserNodeMapping(
    requestBody: Record<string, any> = {}
  ): Promise<ESPAPIResponse> {
    return await NodeMappingHelper.verifyUserNodeMapping(requestBody);
  }

  /**
   * Sets the network credentials for the device.
   * @param ssid - The SSID of the Wi-Fi network.
   * @param passphrase - The passphrase of the Wi-Fi network.
   */
  /**
   * Asks the device to clear its Wi-Fi state over the open provisioning session.
   *
   * Sent on the network-control endpoint, so it needs an established session and
   * leaves the user-node association intact — only Wi-Fi credentials are cleared.
   * That is what makes {@link retryNetworkCredentials} possible after a wrong
   * password, instead of making the user factory reset the board.
   * @returns `true` when the device acknowledged the reset.
   */
  async resetWifiStatus(): Promise<boolean> {
    if (!this.ESPProvisionAdapter.resetWifiStatus) {
      return false;
    }

    return this.ESPProvisionAdapter.resetWifiStatus(this.name);
  }

  /**
   * Re-sends Wi-Fi credentials after {@link resetWifiStatus} and runs whatever
   * the original flow still owes, reusing the association from the first attempt.
   *
   * Sending credentials alone is not enough: on the MQTT flow node mapping and
   * time zone setup follow them, and skipping those leaves a device on Wi-Fi that
   * never appears in the user's account.
   * @param ssid - Wi-Fi SSID, unchanged from the first attempt.
   * @param passphrase - The corrected Wi-Fi password.
   * @param onProgress - Progress callback; emits the same messages as `provision`.
   * @throws {ESPProvError} When no association has completed on this device yet.
   */
  async retryNetworkCredentials(
    ssid: string,
    passphrase: string,
    onProgress: (message: ESPProvResponse) => void
  ): Promise<void> {
    const resumeState = this.provisionResumeState;
    if (!resumeState) {
      throw new ESPProvError(ProvErrorCodes.FAILED_PROV);
    }


    if (resumeState.flow === ProvisionType.MQTT) {
      await this.sendNetworkCredentialsAndCompleteMQTT(
        ssid,
        passphrase,
        resumeState.nodeID,
        resumeState.secretKey,
        onProgress,
        resumeState.groupId
      );
      // The association step that reports the node id is not replayed, so the
      // caller is told it here instead.
      onProgress({
        status: ESPProvResponseStatus.succeed,
        description: resumeState.nodeID,
        data: { nodeId: resumeState.nodeID },
      });
      return;
    }

    await this.provisionNetworkCredentials(ssid, passphrase, onProgress);
    onProgress({
      status: ESPProvResponseStatus.succeed,
      description: resumeState.nodeId ?? ESPProvProgressMessages.DEVICE_PROVISIONED,
      data: resumeState.nodeId ? { nodeId: resumeState.nodeId } : undefined,
    });
  }

  async setNetworkCredentials(
    ssid: string,
    passphrase: string
  ): Promise<ESPProvisionStatus> {
    // Start user device association
    const response = await this.ESPProvisionAdapter.provision(
      this.name,
      ssid,
      passphrase
    );
    return response;
  }
}

export { ESPDevice };
