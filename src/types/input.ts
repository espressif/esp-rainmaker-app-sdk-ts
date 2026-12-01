/*
 * SPDX-FileCopyrightText: 2025 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { ESPCmdRespRequestStatus } from "./ESPModules";
import { ESPLocalControlAdapterInterface } from "../services/ESPTransport/ESPLocalControlAdapterInterface";
import { ESPLocalDiscoveryAdapterInterface } from "../services/ESPTransport/ESPLocalDiscoveryAdapterInterface";
import { ESPBleControlAdapterInterface } from "../services/ESPTransport/ESPBleControlAdapterInterface";
import { ESPBleDiscoveryAdapterInterface } from "../services/ESPTransport/ESPBleDiscoveryAdapterInterface";
import {
  ESPNotificationAdapterInterface,
  ESPOauthAdapterInterface,
  ESPAppUtilityAdapterInterface,
  ESPNativeLoginAdapterInterface,
} from "./adapter";
import { ESPRMNodeInterface } from "./node";
import { ESPProvisionAdapterInterface } from "./provision";
import { ESPRMStorageAdapterInterface } from "./storage";
import { ESPRMEventType } from "./subscription";

/**
 * Configuration options for ESPRMBase SDK.
 */
interface ESPRMBaseConfig {
  baseUrl: string;
  claimUrl?: string;
  authUrl?: string;
  redirectUrl?: string;
  clientId?: string;
  version?: string;
  provisionAdapter?: ESPProvisionAdapterInterface;
  customStorageAdapter?: ESPRMStorageAdapterInterface;
  localDiscoveryAdapter?: ESPLocalDiscoveryAdapterInterface;
  localControlAdapter?: ESPLocalControlAdapterInterface;
  bleDiscoveryAdapter?: ESPBleDiscoveryAdapterInterface;
  bleControlAdapter?: ESPBleControlAdapterInterface;
  notificationAdapter?: ESPNotificationAdapterInterface;
  oauthAdapter?: ESPOauthAdapterInterface;
  /**
   * Optional on-device sign-in adapter. When supplied, `loginWithOauth`
   * prefers the platform's own account UI for providers it supports and
   * falls back to `oauthAdapter`'s browser flow otherwise.
   */
  nativeLoginAdapter?: ESPNativeLoginAdapterInterface;
  appUtilityAdapter?: ESPAppUtilityAdapterInterface;
}

/**
 * Configuration options for ESPRMAPIManager.
 */
interface ESPRMAPIManagerConfig {
  baseUrl: string;
  version: string;
}

/**
 * Request payload for user sign-up.
 */
interface SignUpRequest {
  user_name: string;
  password: string;
}

/**
 * Request payload for confirming a user's registration.
 */
interface ConfirmUserRequest {
  user_name: string;
  verification_code: string;
  tags?: string[];
}

/**
 * Request payload for logging in with a password.
 */
interface LoginWithPasswordRequest extends SignUpRequest {}

/**
 * Request payload for logging in with an OTP.
 */
interface LoginWithOTPRequest extends ConfirmUserRequest {
  session: string;
}

/**
 * Request payload for setting a new password.
 */
interface SetNewPasswordRequest extends SignUpRequest {
  verification_code: string;
}

/**
 * Data structure for user tokens.
 */
interface UserTokensData {
  idToken: string;
  accessToken: string;
  refreshToken: string;
}

/**
 * Options for exchanging an OAuth authorization code for tokens via
 * `ESPRMAuth.loginWithOauthCode`.
 */
interface LoginWithOauthCodeOptions {
  /**
   * When `true`, adds the `wechat_token_only=true` flag to the token request.
   * Required by the WeChat (CN region) token-only exchange.
   */
  wechatTokenOnly?: boolean;
  /**
   * Identity provider name sent as `identity_provider` with the token request,
   * telling the token endpoint which IdP issued the code. Defaults to
   * `ESPIdProvider.WECHAT` when `wechatTokenOnly` is `true`; otherwise omitted
   * unless provided.
   */
  identityProvider?: ESPIdProvider | string;
}

/**
 * Request payload for native federated sign-in, exchanging a provider issued ID
 * token for RainMaker session tokens via `ESPRMAuth.loginWithFederatedToken`.
 */
interface LoginWithFederatedTokenRequest {
  id_token: string;
}

/**
 * Request payload for changing a user's password.
 */
interface ChangePasswordRequest {
  password: string;
  newpassword: string;
}

/**
 * Request payload for logging out.
 */
interface LogoutRequest {
  logout_all?: boolean;
}

/**
 * Request payload for retrieving user information.
 */
interface GetUserInfoRequest {
  custom_data?: boolean;
}

/**
 * Type alias for the names of user tokens.
 */
type tokenName = keyof UserTokensData;

/**
 * Interface representing a group of nodes.
 */
interface ESPRMGroupInterface {
  name: string;
  id: string;
  isPrimaryUser?: boolean;
  totalNodes?: number;
  parentGroupId?: string;
  type?: string;
  mutuallyExclusive?: boolean;
  nodes?: string[];
  nodeDetails?: ESPRMNodeInterface[];
  subGroups?: ESPRMGroupInterface[];
  description?: string;
  metadata?: Record<string, any>;
  customData?: Record<string, any>;
  isMatter?: boolean;
  fabricId?: string;
}

/**
 * Interface representing a group sharing user information.
 */
interface ESPGroupSharingUserInfoInterface {
  username: string;
  metadata?: Record<string, any>;
}

/**
 * Interface representing a group sharing information.
 */
interface ESPGroupSharingInfoInterface {
  groupId: string;
  mutuallyExclusive: boolean;
  primaryUsers?: ESPGroupSharingUserInfoInterface[];
  secondaryUsers?: ESPGroupSharingUserInfoInterface[];
  subGroupsInfo?: ESPGroupSharingInfoInterface[];
  parentGroupsInfo?: ESPGroupSharingInfoInterface[];
}

/**
 * Request payload for creating a new group.
 */
interface CreateGroupRequest {
  name: string;
  nodeIds?: string[];
  description?: string;
  customData?: Record<string, any>;
  type?: string;
  mutuallyExclusive?: boolean;
  metadata?: Record<string, any>;
}

/**
 * Request payload for creating a new sub-group.
 */
interface CreateSubGroupRequest extends CreateGroupRequest {}

/**
 * Parameters for retrieving user nodes.
 */
interface GetUserNodesRequestParams {
  nodeDetails?: boolean;
  nodeConfig?: boolean;
  parameters?: boolean;
  connectivityStatus?: boolean;
  tags?: string;
  showTags?: boolean;
  resultCount?: number;
}

/**
 * Request payload for updating group information.
 */
interface UpdateGroupInfoRequest {
  groupName?: string;
  type?: string;
  mutuallyExclusive?: boolean;
  description?: string;
  groupMetaData?: Record<string, any>;
  customData?: Record<string, any>;
}

/**
 * Request payload for sharing a group with another user.
 */
interface ShareGroupsRequest {
  groupIds: string[];
  toUserName: string;
  makePrimary?: boolean;
  metadata?: Record<string, any>;
}

/**
 * Request payload for transferring group ownership to another user.
 */
interface TransferGroupsRequest
  extends Omit<ShareGroupsRequest, "makePrimary"> {
  assignRoleToSelf?: string;
}

/**
 * Request payload for creating share request of node with another user.
 */
interface ShareWithRequest {
  username: string;
  makePrimary?: boolean;
  metadata?: Record<string, any>;
}

/**
 * Request payload for creating transfer request of node with another user.
 */
interface TransferNodeRequest {
  toUserName: string;
  selfToSecondary?: boolean;
}

/**
 * Request payload for fetching node sharing requests/invitations of current user.
 */
interface FetchNodeSharingRequestsParam {
  primaryUser: boolean;
  recordsNumber?: number;
  nextRequestId?: string;
  nextUserName?: string;
}

/**
 * Request payload for fetching group sharing requests/invitations of current user.
 */
interface FetchGroupSharingRequestsParam {
  primaryUser: boolean;
  recordsNumber?: number;
  nextRequestId?: string;
  nextUserName?: string;
}

/**
 * Represents subscription model event callbacks mapper
 */
type EventCallbacks = {
  [event in ESPRMEventType | string]?: Function[];
};

/**
 * Request payload for fetching groups of current user.
 */
interface GetGroupsRequestParams {
  withNodeList?: boolean;
  withSubGroups?: boolean;
  resultCount?: number;
}

/**
 * Request payload for fetching group of current user by id.
 */
interface GetGroupByIdRequestParams
  extends Omit<GetGroupsRequestParams, "resultCount"> {
  id: string;
  withNodeDetails?: boolean;
}

/**
 * Request payload for fetching group of current user by name.
 */
interface GetGroupByNameRequestParams
  extends Omit<GetGroupsRequestParams, "resultCount"> {
  name: string;
  withNodeDetails?: boolean;
}

/**
 * Request payload for sharing group with other user.
 */
interface ShareGroupRequest extends Omit<ShareGroupsRequest, "groupIds"> {}

/**
 * Request payload for transfering group with other user.
 */
interface TransferGroupRequest
  extends Omit<TransferGroupsRequest, "groupIds"> {}

/**
 * Request payload for fetching sharing info of current group.
 */
interface GetSharingInfoRequest {
  metadata?: boolean;
  withSubGroups?: boolean;
  withParentGroups?: boolean;
}

/**
 * Request payload for creating platform endpoint.
 */
interface CreatePlatformEndpointRequest {
  platform: string;
  deviceToken: string;
  type?: string;
}

/**
 * Represents the parameters for a device.
 */
interface DeviceParams {
  [paramName: string]: any;
}

/**
 * Represents the payload containing parameters for a node.
 */
interface NodePayload {
  [deviceName: string]: DeviceParams[];
}

/**
 * Represents the payload containing parameters for multiple nodes.
 */
interface MultipleNodePayload {
  nodeId: string;
  payload: NodePayload;
}

/**
 * Enum for property check mode of hasProperty helper method.
 */
enum PropertyCheckMode {
  OwnPropertyOnly,
  PrototypeChain,
}

/**
 * Represents the permission type for custom data.
 */
interface PermissionType {
  read?: string[];
  write?: string[];
}

/**
 * Represents the data entry for custom data.
 */
interface DataEntry<T = unknown> {
  value?: T;
  perms?: PermissionType[] | null;
}

/**
 * Represents the request payload for user custom data.
 */
type UserCustomDataRequest = Record<string, DataEntry | null>;

/**
 * Represents the response payload for user custom data.
 */
type UserCustomDataResponse = Record<string, DataEntry>;

/**
 * Represents the identity provider for OAuth login.
 */
enum ESPIdProvider {
  GITHUB = "GitHub",
  GOOGLE = "Google",
  SIGN_IN_WITH_APPLE = "SignInWithApple",
  /** WeChat (CN region). The code is acquired natively and exchanged via
   * `loginWithOauthCode`; this provider has no browser authorize flow. */
  WECHAT = "WECHATNOVA",
}

/**
 * Represents the identity provider for native federated sign-in via
 * `ESPRMAuth.loginWithFederatedToken`.
 *
 * These values are sent as the `provider` path segment of the federated
 * sign-in endpoint and are distinct from the {@link ESPIdProvider} names used
 * by the browser based OAuth flow.
 *
 * @remarks
 * `GOOGLE` and `APPLE` are accepted by the backend. Providers reserved for
 * future use, such as `facebook` and `wechat`, are rejected with error code
 * `101113`.
 */
enum ESPFederatedProvider {
  GOOGLE = "google",
  APPLE = "apple",
}

/**
 * Represents the supported user roles for assuming a role.
 */
enum ESPUserRole {
  /** MQTT role - works with group_ids and node_ids. Default role if not specified. */
  MQTT = "mqtt",
  /** Video stream role - requires node_ids to generate credentials. */
  VIDEOSTREAM = "videostream",
}

/**
 * Request payload for assuming user role.
 *
 * This API allows a user to assume a role and get temporary security credentials for MQTT and other AWS services.
 *
 * @remarks
 * - `userRole` is optional. If not provided or empty, it defaults to "mqtt". Can be either a string (for future flexibility) or ESPUserRole enum value. Only the values "mqtt" and "videostream" are supported. Any other value will result in an error.
 * - `videostream` role requires `nodeIds` to generate credentials.
 * - `mqtt` role works with `groupIds` and `nodeIds`.
 * - `groupIds` and `nodeIds` are both optional arrays (max 5 each). Only one of them can be non-empty in a request. Cannot be provided together.
 * - If both `groupIds` and `nodeIds` are empty or omitted, credentials will be granted for all groups the user has access to.
 */
interface AssumeRoleRequest {
  userRole?: string | ESPUserRole;
  groupIds?: string[];
  nodeIds?: string[];
}
/**
 * Request payload for adding a command-response request.
 *
 * @remarks
 * - `nodeIds` accepts 1–25 unique node ids.
 * - `cmdId` must match a command ID registered on the firmware via
 *   `esp_rmaker_cmd_register()`. Sending an unregistered ID causes the device
 *   to return `ESP_RMAKER_CMD_STATUS_NOT_FOUND` (status 4). Valid range: 0–65535.
 * - `data` may be a string or a JSON object.
 * - `timeoutSeconds` may be omitted (backend default 30), set to -1 for no
 *   expiry until the node reports success/failure, or 1–2592000 otherwise.
 * - `isBase64: true` marks `data` as base64-encoded binary content.
 * - `override: true` replaces any pending request of the same cmdId for a node.
 */
interface ESPCmdRespSendRequest {
  nodeIds: string[];
  cmdId: number;
  data: Record<string, unknown> | string;
  timeoutSeconds?: number;
  isBase64?: boolean;
  override?: boolean;
}

/**
 * Request payload for sending a command-response request from a node instance.
 * `nodeIds` defaults to the target node's id.
 */
type ESPCmdRespNodeSendRequest = Omit<ESPCmdRespSendRequest, "nodeIds">;

/**
 * Request parameters for cancelling command-response requests.
 *
 * At least one of `requestId` or `nodeId` must be provided.
 * - If `requestId` is provided alone: cancels that specific request across all nodes.
 * - If `nodeId` is provided alone: cancels all pending commands for that node.
 * - If `nodeId` and `cmdId` are provided: cancels pending commands for that node with the specific cmd ID.
 */
interface ESPCmdRespCancelRequest {
  requestId?: string;
  nodeId?: string;
  cmdId?: number;
}

/**
 * Filter and pagination options for fetching command-response requests.
 *
 * @remarks
 * At least one of `requestId`, `nodeId`, or `status` is required by the API.
 * - `startTime` and `endTime` must be provided together (epoch seconds).
 * - `cmdId` and `status` are only valid together with `nodeId`, except `status`
 *   may be used alone to list all matching requests for the current user.
 * - `descOrder` controls sort direction (backend default is `true`).
 * - `resultCount` maps to `num_records` (backend default is 10).
 */
interface ESPCmdRespListParams {
  requestId?: string;
  nodeId?: string;
  status?: ESPCmdRespRequestStatus;
  startTime?: number;
  endTime?: number;
  cmdId?: number;
  descOrder?: boolean;
  resultCount?: number;
}

/**
 * Internal params for GET /user/file/upload_request query.
 */
interface ESPFileUploadRequestParams {
  fileName: string;
  entityType: string;
  entityId?: string;
  md5Checksum?: string;
}

/**
 * Params for POST /user/file/upload_confirm.
 */
interface ESPFileConfirmParams {
  description?: string;
  metadata?: Record<string, unknown>;
  fileType?: string;
  public?: boolean;
}

/**
 * Merged params for file upload flows.
 */
interface ESPFileUploadParams
  extends ESPFileUploadRequestParams,
    ESPFileConfirmParams {}

/**
 * Filter and pagination options for GET /user/file (list mode).
 */
interface ESPFileListParams {
  fileName?: string;
  entityType?: string;
  entityId?: string;
  fileType?: string;
  userName?: string;
  resultCount?: number;
  startId?: string;
}

/**
 * Optional params for GET /user/file when fetching a single file by id.
 */
interface ESPFileGetByIdParams {
  userName?: string;
}

/**
 * Internal fetch params for GET /user/file.
 */
interface ESPFileFetchParams extends ESPFileListParams {
  fileId?: string;
}

/**
 * Params for PUT /user/file.
 */
interface ESPFileUpdateParams {
  public?: boolean;
}

/**
 * Upload progress status phases.
 */
enum ESPFileUploadProgressStatus {
  creatingRequest = "creating_request",
  uploading = "uploading",
  confirming = "confirming",
}

/**
 * Upload progress payload delivered to optional callbacks.
 */
interface ESPFileUploadProgress {
  status: ESPFileUploadProgressStatus;
  message: string;
}

type ESPFileUploadProgressCallback = (
  progress: ESPFileUploadProgress
) => void;

type ESPFileDownloadFormat = "arrayBuffer" | "uint8Array" | "blob";

type ESPFileDownloadResult = ArrayBuffer | Uint8Array | Blob;

/**
 * Options for downloading file bytes from a presigned URL.
 */
interface ESPFileDownloadOptions {
  signal?: AbortSignal;
  refreshIfNeeded?: boolean;
  format?: ESPFileDownloadFormat;
}

/**
 * Params for {@link ESPRMUser.downloadFile}.
 */
type ESPFileDownloadParams = ESPFileGetByIdParams & ESPFileDownloadOptions;

export {
  ESPRMBaseConfig,
  ESPRMAPIManagerConfig,
  SignUpRequest,
  ConfirmUserRequest,
  LoginWithPasswordRequest,
  LoginWithOTPRequest,
  SetNewPasswordRequest,
  UserTokensData,
  LoginWithOauthCodeOptions,
  LoginWithFederatedTokenRequest,
  ESPCmdRespNodeSendRequest,
  ESPCmdRespSendRequest,
  ESPCmdRespCancelRequest,
  ESPCmdRespListParams,
  ChangePasswordRequest,
  LogoutRequest,
  GetUserInfoRequest,
  tokenName,
  CreateGroupRequest,
  ESPRMGroupInterface,
  GetUserNodesRequestParams,
  UpdateGroupInfoRequest,
  ShareGroupsRequest,
  TransferGroupsRequest,
  ShareWithRequest,
  TransferNodeRequest,
  FetchNodeSharingRequestsParam,
  EventCallbacks,
  GetGroupsRequestParams,
  GetGroupByIdRequestParams,
  CreateSubGroupRequest,
  GetGroupByNameRequestParams,
  ShareGroupRequest,
  TransferGroupRequest,
  ESPGroupSharingUserInfoInterface,
  ESPGroupSharingInfoInterface,
  GetSharingInfoRequest,
  FetchGroupSharingRequestsParam,
  CreatePlatformEndpointRequest,
  DeviceParams,
  NodePayload,
  MultipleNodePayload,
  PropertyCheckMode,
  PermissionType,
  DataEntry,
  UserCustomDataRequest,
  UserCustomDataResponse,
  ESPIdProvider,
  ESPFederatedProvider,
  ESPUserRole,
  AssumeRoleRequest,
  ESPFileUploadRequestParams,
  ESPFileConfirmParams,
  ESPFileUploadParams,
  ESPFileListParams,
  ESPFileGetByIdParams,
  ESPFileFetchParams,
  ESPFileUpdateParams,
  ESPFileUploadProgressStatus,
  ESPFileUploadProgress,
  ESPFileUploadProgressCallback,
  ESPFileDownloadFormat,
  ESPFileDownloadResult,
  ESPFileDownloadOptions,
  ESPFileDownloadParams,
};
