/*
 * SPDX-FileCopyrightText: 2025 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { ESPFederatedProvider, ESPIdProvider } from "../types/input";

/**
 * An object containing the HTTP methods commonly used in API requests.
 *
 * @enum {string}
 */
const HTTPMethods = {
  /** Represents the GET HTTP method. */
  GET: "GET",
  /** Represents the PUT HTTP method. */
  PUT: "PUT",
  /** Represents the POST HTTP method. */
  POST: "POST",
  /** Represents the DELETE HTTP method. */
  DELETE: "DELETE",
} as const;

/**
 * An object containing the API endpoint paths used in the application.
 *
 * @enum {string}
 */
const APIEndpoints = {
  /** The endpoint for user operations. */
  USER: "user2",
  /** The endpoint for password recovery. */
  FORGOTPASSWORD: "forgotpassword2",
  /** The endpoint for user login. */
  LOGIN: "login2",
  /** The endpoint for password operations. */
  PASSWORD: "password2",
  /** The endpoint for user logout. */
  LOGOUT: "logout2",
  /** The endpoint for token operations. */
  TOKEN: "token",
  /** The endpoint for authorization. */
  AUTHORIZE: "authorize",
  /** The endpoint for native federated sign-in. The provider name is appended as a path segment. */
  AUTH_FEDERATED: "auth/federated",
  /** The endpoint for user node groups. */
  USER_GROUP: "user/node_group",
  /** The endpoint for user nodes mapping. */
  USER_NODE_MAP: "user/nodes/mapping",
  /** The endpoint for user nodes. */
  USER_NODE: "user/nodes",
  /** The endpoint for user nodes params. */
  USER_NODE_PARAM: "user/nodes/params",
  /** The endpoint for the node command-response framework (create/get command requests). */
  USER_NODE_CMD: "user/nodes/cmd",
  /** The endpoint for user node status. */
  USER_NODE_STATUS: "user/nodes/status",
  /** The endpoint for user node config. */
  USER_NODE_CONFIG: "user/nodes/config",
  /** Signed node config via cloud proxy. */
  USER_NODE_PROXY_CONFIG: "user/nodes/{nodeId}/proxy/config",
  /** Signed node init params via cloud proxy. */
  USER_NODE_PROXY_INITPARAMS: "user/nodes/{nodeId}/proxy/initparams",
  /** Signed node params via cloud proxy. */
  USER_NODE_PROXY_PARAMS: "user/nodes/{nodeId}/proxy/params",
  /** The endpoint for user node sharing. */
  USER_NODE_SHARING: "user/nodes/sharing",
  /** The endpoint for user node sharing requests/invitations. */
  USER_NODE_SHARING_REQUESTS: "user/nodes/sharing/requests",
  /** The endpoint for user node group sharing info. */
  USER_GROUP_SHARING: "user/node_group/sharing",
  /** The endpoint for user node group sharing requests/invitations. */
  USER_GROUP_SHARING_REQUESTS: "user/node_group/sharing/requests",
  /** The endpoint for user push notifications mobile platform endpoint. */
  USER_PUSH_NOTIFICATION_MOBILE_PLATFORM_ENDPOINT:
    "user/push_notification/mobile_platform_endpoint",
  /** The endpoint for user custom data. */
  USER_CUSTOM_DATA: "user/custom_data",
  /** The endpoint for user nodes OTA update. */
  USER_NODES_OTA_UPDATE: "user/nodes/ota_update",
  /** The endpoint for user nodes OTA status. */
  USER_NODES_OTA_STATUS: "user/nodes/ota_status",
  /** The endpoint for user node time series simple data. */
  USER_NODE_SIMPLE_TS_DATA: "user/nodes/simple_tsdata",
  /** The endpoint for user node time series data. */
  USER_NODE_TS_DATA: "user/nodes/tsdata",
  /** The endpoint for user node automation. */
  USER_NODE_AUTOMATION: "user/node_automation",
  /** The endpoint for user file operations. */
  USER_FILE: "user/file",
  /** The endpoint for user file upload request. */
  USER_FILE_UPLOAD_REQUEST: "user/file/upload_request",
  /** The endpoint for user file upload confirm. */
  USER_FILE_UPLOAD_CONFIRM: "user/file/upload_confirm",
  /** The endpoint for user node mapping initiation. */
  USER_NODE_MAPPING_INITIATE: "user/nodes/mapping/initiate",
  /** The endpoint for user node mapping verification. */
  USER_NODE_MAPPING_VERIFY: "user/nodes/mapping/verify",
  /** The endpoint for retriving mqtt host. */
  MQTT_HOST: "mqtt_host",

  /** The endpoint for initiating claiming. */
  CLAIM_INITIATE: "claim/initiate",
  /** The endpoint for verifying claiming. */
  CLAIM_VERIFY: "claim/verify",
  /** The endpoint for assuming user role. */
  USER_ASSUME_ROLE: "user/assume_role",
} as const;

/**
 * An object containing keys used for accessing stored fields in client storage.
 */
const StorageKeys = {
  /** Key for storing the access token. */
  ACCESSTOKEN: "com.esprmbase.accessToken",
  /** Key for storing the ID token. */
  IDTOKEN: "com.esprmbase.idToken",
  /** Key for storing the refresh token. */
  REFRESHTOKEN: "com.esprmbase.refreshToken",
  /** Key for storing the user id and device token map. */
  USER_DEVICETOKEN_MAP: "com.esprmbase.userDeviceTokenMap",
};

/**
 * An object containing error codes related to configuration issues.
 *
 * @enum {string}
 */
const ConfigErrorCodes = {
  /** Error code indicating the SDK is not configured. */
  SDK_NOT_CONFIGURED: "SDK_NOT_CONFIGURED",
  /** Error code indicating the provided configuration object is invalid. */
  INVALID_CONFIG_OBJECT: "INVALID_CONFIG_OBJECT",
  /** Error code indicating the base URL is invalid. */
  INVALID_BASE_URL: "INVALID_BASE_URL",
  /** Error code indicating the claim base URL is invalid. */
  INVALID_CLAIM_BASE_URL: "INVALID_CLAIM_BASE_URL",
  /** Error code indicating the auth URL is invalid. */
  INVALID_AUTH_URL: "INVALID_AUTH_URL",
  /** Error code indicating a redirect URL is required when auth URL is provided. */
  REDIRECT_URL_REQUIRED: "REDIRECT_URL_REQUIRED",
  /** Error code indicating the provided redirect URL is invalid. */
  INVALID_REDIRECT_URL: "INVALID_REDIRECT_URL",
  /** Error code indicating the client ID is required and cannot be empty. */
  CLIENT_ID_REQUIRED: "CLIENT_ID_REQUIRED",
  /** Error code indicating an invalid transport mode. */
  INVALID_TRANSPORT_MODE: "INVALID_TRANSPORT_MODE",
} as const;

/**
 * An object containing error codes related to validation issues.
 *
 * @enum {string}
 */
const ValidationErrorCodes = {
  /** Error code indicating the login password is missing. */
  MISSING_LOGIN_PASSWORD: "MISSING_LOGIN_PASSWORD",
  /** Error code indicating the session token is missing from the login request. */
  MISSING_LOGIN_REQUEST_SESSION_TOKEN: "MISSING_LOGIN_REQUEST_SESSION_TOKEN",
  /** Error code indicating the verification code is missing from the login request. */
  MISSING_LOGIN_REQUEST_VERIFICATION_CODE:
    "MISSING_LOGIN_REQUEST_VERIFICATION_CODE",
} as const;

/**
 * An object containing error codes related to storage adapter issues.
 *
 * @enum {string}
 */
const StorageAdapterErrorCodes = {
  /** Error code indicating the default storage adapter API is unsupported. */
  UNSUPPORTED_DEFAULT_STORAGE_ADAPTER_API:
    "UNSUPPORTED_DEFAULT_STORAGE_ADAPTER_API",
} as const;

/**
 * An object containing error codes related to API call validation issues.
 *
 * @enum {string}
 */
const APICallValidationErrorCodes = {
  /** Error code indicating the group ID is missing. */
  MISSING_GROUP_ID: "MISSING_GROUP_ID",
  /** Error code indicating the group name is missing. */
  MISSING_GROUP_NAME: "MISSING_GROUP_NAME",
  /** Error code indicating the node list is missing. */
  MISSING_NODE_LIST: "MISSING_NODE_LIST",
  /** Error code indicating the node ID is missing. */
  MISSING_NODE_ID: "MISSING_NODE_ID",
  /** Error code indicating the secret key is missing. */
  MISSING_SECRET_KEY: "MISSING_SECRET_KEY",
  /** Error code indicating the group update info is missing. */
  MISSING_GROUP_UPDATE_INFO: "MISSING_GROUP_UPDATE_INFO",
  /** Error code indicating the delete endpoint parameters are missing. */
  MISSING_DELETE_ENDPOINT_PARAMS: "MISSING_DELETE_ENDPOINT_PARAMS",
  /** Error code indicating the device list refresh is required. */
  DEVICE_LIST_REFRESH_REQUIRED: "DEVICE_LIST_REFRESH_REQUIRED",
  /** Error code indicating the node is unreachable. */
  NODE_UNREACHABLE: "NODE_UNREACHABLE",
  /** Error code indicating invalid event type. */
  INVALID_EVENT_TYPE: "INVALID_EVENT_TYPE",
  /** Error code indicating the base URL is missing. */
  MISSING_BASE_URL: "MISSING_BASE_URL",
  /** Error code indicating the BLE device name is missing. */
  MISSING_BLE_DEVICE_NAME: "MISSING_BLE_DEVICE_NAME",
  /** Error code indicating the timezone string format is invalid. */
  INVALID_TIMEZONE_FORMAT: "INVALID_TIMEZONE_FORMAT",
  /** Error code indicating the time service is not available. */
  TIME_SERVICE_NOT_AVAILABLE: "TIME_SERVICE_NOT_AVAILABLE",
  /** Error code indicating the timezone parameter is not available. */
  TIMEZONE_PARAM_NOT_AVAILABLE: "TIMEZONE_PARAM_NOT_AVAILABLE",
  /** Error code indicating the OTA job ID is missing. */
  MISSING_OTA_JOB_ID: "MISSING_OTA_JOB_ID",
  /** Error code indicating the parameter does not support time series data. */
  INVALID_TS_PARAMETER: "INVALID_TS_PARAMETER",
  /** Error code indicating the parameter does not support simple time series data. */
  INVALID_SIMPLE_TS_PARAMETER: "INVALID_SIMPLE_TS_PARAMETER",
  /** Error code indicating invalid data type for time series data. */
  INVALID_TS_DATA_TYPE: "INVALID_TS_DATA_TYPE",
  /** Error code indicating both numIntervals and startTime/endTime are provided. */
  INVALID_TS_PARAMETER_MIXED: "INVALID_TS_PARAMETER_MIXED",
  /** Error code indicating missing timestamp in time series request. */
  MISSING_TS_TIMESTAMP: "MISSING_TS_TIMESTAMP",
  /** Error code indicating invalid time range in time series request. */
  INVALID_TS_TIME_RANGE: "INVALID_TS_TIME_RANGE",
  /** Error code indicating invalid result count in time series request. */
  INVALID_TS_RESULT_COUNT: "INVALID_TS_RESULT_COUNT",
  /** Error code indicating invalid timestamp in time series request. */
  INVALID_TS_TIMESTAMP: "INVALID_TS_TIMESTAMP",
  /** Error code indicating the node reference is no longer valid. */
  INVALID_NODE_REFERENCE: "INVALID_NODE_REFERENCE",
  /** Error code indicating invalid time interval in time series request. */
  INVALID_TS_INTERVAL: "INVALID_TS_INTERVAL",
  /** Error code indicating invalid aggregation interval in time series request. */
  INVALID_TS_AGGREGATION_INTERVAL: "INVALID_TS_AGGREGATION_INTERVAL",
  /** Error code indicating invalid aggregation method in time series request. */
  INVALID_TS_AGGREGATION: "INVALID_TS_AGGREGATION",
  /** Error code indicating invalid week start in time series request. */
  INVALID_TS_WEEK_START: "INVALID_TS_WEEK_START",
  /** Error code indicating invalid differential configuration in time series request. */
  INVALID_TS_DIFFERENTIAL: "INVALID_TS_DIFFERENTIAL",
  /** Error code indicating invalid reset on negative configuration in time series request. */
  INVALID_TS_RESET_ON_NEGATIVE: "INVALID_TS_RESET_ON_NEGATIVE",
  /** Error code indicating invalid timezone in time series request. */
  INVALID_TS_TIMEZONE: "INVALID_TS_TIMEZONE",
  /** Error code indicating missing aggregation interval in time series request when aggregate is provided. */
  MISSING_TS_AGGREGATION_INTERVAL: "MISSING_TS_AGGREGATION_INTERVAL",
  /** Error code indicating the aggregation method is not supported for the parameter's data type. */
  INVALID_TS_AGGREGATION_FOR_DATA_TYPE: "INVALID_TS_AGGREGATION_FOR_DATA_TYPE",
  /** Error code indicating the latest aggregation method is not supported for the given aggregation interval. */
  INVALID_TS_LATEST_AGGREGATION_INTERVAL:
    "INVALID_TS_LATEST_AGGREGATION_INTERVAL",
  /** Error code indicating invalid data type for simple time series data. */
  INVALID_SIMPLE_TS_DATA_TYPE: "INVALID_SIMPLE_TS_DATA_TYPE",
  /** Error code indicating the data type does not support simple time series aggregates. */
  INVALID_SIMPLE_TS_AGG_DATA_TYPE: "INVALID_SIMPLE_TS_AGG_DATA_TYPE",
  /** Error code indicating invalid aggregation window in simple time series aggregates request. */
  INVALID_SIMPLE_TS_AGG_WINDOW: "INVALID_SIMPLE_TS_AGG_WINDOW",
  /** Error code indicating missing aggregation window in simple time series aggregates range request. */
  MISSING_SIMPLE_TS_AGG_WINDOW: "MISSING_SIMPLE_TS_AGG_WINDOW",
  /** Error code indicating invalid date in simple time series aggregates request. */
  INVALID_SIMPLE_TS_AGG_DATE: "INVALID_SIMPLE_TS_AGG_DATE",
  /** Error code indicating invalid date range in simple time series aggregates request. */
  INVALID_SIMPLE_TS_AGG_DATE_RANGE: "INVALID_SIMPLE_TS_AGG_DATE_RANGE",
  /** Error code indicating invalid result count in simple time series aggregates request. */
  INVALID_SIMPLE_TS_AGG_RESULT_COUNT: "INVALID_SIMPLE_TS_AGG_RESULT_COUNT",
  /** Error code indicating the automation name is missing. */
  MISSING_AUTOMATION_NAME: "MISSING_AUTOMATION_NAME",
  /** Error code indicating the automation events are missing. */
  MISSING_AUTOMATION_EVENTS: "MISSING_AUTOMATION_EVENTS",
  /** Error code indicating the automation actions are missing. */
  MISSING_AUTOMATION_ACTIONS: "MISSING_AUTOMATION_ACTIONS",
  /** Error code indicating the latitude is missing. */
  MISSING_LATITUDE: "MISSING_LATITUDE",
  /** Error code indicating the longitude is missing. */
  MISSING_LONGITUDE: "MISSING_LONGITUDE",
  /** Error code indicating the geo coordinates are missing. */
  MISSING_GEO_COORDINATES: "MISSING_GEO_COORDINATES",
  /** Error code indicating the geo coordinates are invalid. */
  INVALID_GEO_COORDINATES: "INVALID_GEO_COORDINATES",
  /** Error code indicating the automation ID is missing. */
  MISSING_AUTOMATION_ID: "MISSING_AUTOMATION_ID",
  /** Error code indicating the automation update details are missing. */
  MISSING_AUTOMATION_UPDATE_DETAILS: "MISSING_AUTOMATION_UPDATE_DETAILS",
  /** Error code indicating the oauth adapter is missing. */
  MISSING_OAUTH_ADAPTER: "MISSING_OAUTH_ADAPTER",
  /** Error code indicating the identity provider is missing. */
  MISSING_IDENTITY_PROVIDER: "MISSING_IDENTITY_PROVIDER",
  /** Error code indicating the auth URL is missing. */
  MISSING_AUTH_URL: "MISSING_AUTH_URL",
  /** Error code indicating the redirect URL is missing. */
  MISSING_REDIRECT_URL: "MISSING_REDIRECT_URL",
  /** Error code indicating the client ID is missing. */
  MISSING_CLIENT_ID: "MISSING_CLIENT_ID",
  /** Error code indicating the oauth code is missing. */
  MISSING_OAUTH_CODE: "MISSING_OAUTH_CODE",
  /** Error code indicating the federated identity provider is missing. */
  MISSING_FEDERATED_PROVIDER: "MISSING_FEDERATED_PROVIDER",
  /** Error code indicating the provider issued ID token is missing. */
  MISSING_PROVIDER_ID_TOKEN: "MISSING_PROVIDER_ID_TOKEN",
  /** Error code indicating invalid parameter value. */
  INVALID_PARAMETER_VALUE: "INVALID_PARAMETER_VALUE",
  /** Error code indicating the custom parameter name is missing. */
  MISSING_CUSTOM_PARAM_NAME: "MISSING_CUSTOM_PARAM_NAME",
  /** Error code indicating the custom parameter data type is missing. */
  MISSING_CUSTOM_PARAM_DATA_TYPE: "MISSING_CUSTOM_PARAM_DATA_TYPE",
  /** Error code indicating that the number of node IDs exceeds the maximum allowed. */
  INVALID_ASSUME_ROLE_NODE_IDS_COUNT: "INVALID_ASSUME_ROLE_NODE_IDS_COUNT",
  /** Error code indicating that the number of group IDs exceeds the maximum allowed. */
  INVALID_ASSUME_ROLE_GROUP_IDS_COUNT: "INVALID_ASSUME_ROLE_GROUP_IDS_COUNT",
  /** Error code indicating that an invalid user role was provided. */
  INVALID_ASSUME_ROLE_USER_ROLE: "INVALID_ASSUME_ROLE_USER_ROLE",
  /** Error code indicating that both group_ids and node_ids are provided when only one is allowed. */
  INVALID_ASSUME_ROLE_PARAMS: "INVALID_ASSUME_ROLE_PARAMS",
  /** Error code indicating that node_ids is required for videostream role. */
  MISSING_ASSUME_ROLE_NODE_IDS_FOR_VIDEOSTREAM:
    "MISSING_ASSUME_ROLE_NODE_IDS_FOR_VIDEOSTREAM",
  /** Error code indicating invalid command ID (must be 0–65535). */
  INVALID_COMMAND_ID: "INVALID_COMMAND_ID",
  /** Error code indicating invalid command timeout (-1 or 1–2592000). */
  INVALID_COMMAND_TIMEOUT: "INVALID_COMMAND_TIMEOUT",
  /** Error code indicating invalid node_ids count for send command (1–25). */
  INVALID_COMMAND_NODE_IDS: "INVALID_COMMAND_NODE_IDS",
  /** Error code indicating duplicate node_ids in send command request. */
  DUPLICATE_COMMAND_NODE_IDS: "DUPLICATE_COMMAND_NODE_IDS",
  /** Error code indicating command data exceeds 64KB. */
  COMMAND_DATA_TOO_LARGE: "COMMAND_DATA_TOO_LARGE",
  /** Error code when neither requestId nor nodeId is provided for cancel. */
  CANCEL_MISSING_REQUIRED_PARAM: "CANCEL_MISSING_REQUIRED_PARAM",
  /** Error code when cmdId is provided without nodeId for cancel. */
  CANCEL_CMD_ID_REQUIRES_NODE_ID: "CANCEL_CMD_ID_REQUIRES_NODE_ID",
  /** Error code indicating the file name is missing. */
  MISSING_FILE_NAME: "MISSING_FILE_NAME",
  /** Error code indicating the file name length is invalid. */
  INVALID_FILE_NAME: "INVALID_FILE_NAME",
  /** Error code indicating the entity type is missing. */
  MISSING_FILE_ENTITY_TYPE: "MISSING_FILE_ENTITY_TYPE",
  /** Error code indicating the entity id is missing for ota_image uploads. */
  MISSING_FILE_ENTITY_ID: "MISSING_FILE_ENTITY_ID",
  /** Error code indicating the file content exceeds the maximum size. */
  FILE_TOO_LARGE: "FILE_TOO_LARGE",
} as const;

/**
 * An object containing API operations.
 *
 * @enum {string}
 */
const APIOperations = {
  /** Represents the add operation. */
  ADD: "add",
  /** Represents the remove operation. */
  REMOVE: "remove",
} as const;

/**
 * An object containing error codes related to token access issues.
 *
 * @enum {string}
 */
const TokenErrorCodes = {
  /** Error code indicating the access token is missing. */
  MISSING_ACCESS_TOKEN: "MISSING_ACCESS_TOKEN",
  /** Error code indicating the refresh token is missing. */
  MISSING_REFRESH_TOKEN: "MISSING_REFRESH_TOKEN",
  /** Error code indicating the session extension failed. */
  EXTEND_SESSION_FAILED: "EXTEND_SESSION_FAILED",
} as const;

/** Protocomm handler paths for BLE control GATT endpoints. */
const BleControlEndpoint = {
  SET_PARAMS: "set_params",
  GET_PARAMS: "get_params",
  GET_CONFIG: "get_config",
} as const;

/** Constants used by BLE control. */
const BleControlConstants = {
  /** Connect attempts before a BLE request gives up, the same as LAN local control. */
  MAX_CONNECT_ATTEMPTS: 3,
  /**
   * Longest one connect attempt may hold the connect lock. Above the native
   * connect timeout (15 s), so it only fires when the adapter never answers.
   */
  CONNECT_ATTEMPT_LIMIT_MS: 20_000,
  /** Code used when an attempt is abandoned because the adapter did not answer. */
  CONNECT_NO_ANSWER_CODE: "CONNECT_NO_ANSWER",
  /** Wait after the last request before reporting, so quick writes share one report. */
  CLOUD_REPORT_DELAY_MS: 500,
} as const;

/**
 * An object containing endpoint paths.
 */
const Endpoint = {
  /** The endpoint for local control. */
  LOCAL_CTRL: "esp_local_ctrl/control",
  /** The endpoint for cloud user association. */
  CLOUD_USER_ASSOCIATION: "cloud_user_assoc",
  /** The endpoint for RainMaker claiming. */
  RM_CLAIM: "rmaker_claim",
  /** The endpoint for challenge-response and get-node-id protocol with the device. */
  CHALLENGE_RESPONSE: "ch_resp",
} as const;

/**
 * User-facing error messages for challenge-response device response validation.
 */
const ChallengeResponseValidationErrors = {
  /** Error message indicating the device returned an unsuccessful status. */
  DEVICE_UNSUCCESSFUL_STATUS: "Device returned unsuccessful status",
  /** Error message indicating the challenge response payload is missing. */
  MISSING_CHALLENGE_RESPONSE_PAYLOAD: "Missing challenge response payload",
  /** Error message indicating the response payload is invalid. */
  INVALID_RESPONSE_PAYLOAD:
    "Invalid response payload: missing payload or nodeId",
  /** Error message when device response parsing fails. */
  FAILED_TO_PARSE_DEVICE_RESPONSE: "Failed to parse device response",
  /** Error message when challenge response format is invalid (e.g. signedChallenge not hex). */
  INVALID_CHALLENGE_RESPONSE_FORMAT: "Invalid challenge response format",
} as const;

const RMakerCapabilities = {
  /** Capability indicating device supports assisted claiming. */
  CLAIM: "claim",
  /** Capability indicating device supports WiFi scanning. */
  WIFI_SCAN: "wifi_scan",
  /** Capability indicating device supports WiFi provisioning. */
  WIFI_PROV: "wifi_prov",
  /** Capability indicating device does not require Proof of Possession. */
  NO_POP: "no_pop",
  /** Capability indicating device supports challenge-response flow. */
  CHALLENGE_RESPONSE: "ch_resp",
  /** Capability indicating device supports control over BLE. */
  BLE_CONTROL: "local_ctrl",
} as const;

/**
 * Enum containing additional claim capabilities.
 * These are capabilities found in versionInfo (rmaker.cap) and should be
 * passed by the consuming application when calling startAssistedClaiming.
 */
enum ClaimCapabilities {
  /** Capability indicating device supports camera claiming with video streaming. */
  CAMERA_CLAIM = "camera_claim",
}

/**
 * Node policy values used during the claiming process.
 */
const ClaimNodePolicies = {
  /** Policy enabling video streaming for camera devices. */
  VIDEOSTREAM: "videostream",
} as const;

/**
 * An object containing error codes related to provisioning issues.
 *
 * @enum {string}
 */
const ProvErrorCodes = {
  /** Error code indicating the provisioning adapter is missing. */
  MISSING_PROV_ADAPTER: "MISSING_PROV_ADAPTER",
  /** Error code indicating the node ID is missing. */
  MISSING_NODE_ID: "MISSING_NODE_ID",
  /** Error code indicating the ID token is missing. */
  MISSING_ID_TOKEN: "MISSING_ID_TOKEN",
  /** Error code indicating the provisioning failed. */
  FAILED_PROV: "FAILED_PROV",
  /** Error code indicating the user device association failed. */
  FAILED_USER_DEVICE_ASSOCIATION: "FAILED_USER_DEVICE_ASSOCIATION",
  /** Error code indicating the user node mapping request creation failed. */
  FAILED_USER_NODE_MAPPING_REQUEST_CREATION:
    "FAILED_USER_NODE_MAPPING_REQUEST_CREATION",
  /** Error code indicating the user node mapping cloud timeout. */
  FAILED_USER_NODE_MAPPING_CLOUD_TIMEOUT:
    "FAILED_USER_NODE_MAPPING_CLOUD_TIMEOUT",
  /** Error code indicating the provision type is invalid. */
  INVALID_PROVISION_TYPE: "INVALID_PROVISION_TYPE",
  /** Error code indicating the mapping response is invalid. */
  INVALID_MAPPING_RESPONSE: "INVALID_MAPPING_RESPONSE",
  /** Error code indicating the challenge response format is invalid. */
  INVALID_CHALLENGE_RESPONSE_FORMAT: "INVALID_CHALLENGE_RESPONSE_FORMAT",
  /** Error code indicating the verify node mapping failed. */
  VERIFY_NODE_MAPPING_FAILED: "VERIFY_NODE_MAPPING_FAILED",
  /** Error code indicating the set network credentials failed. */
  SET_NETWORK_CREDENTIALS_FAILED: "SET_NETWORK_CREDENTIALS_FAILED",
  /** Error code indicating the challenge response is not supported. */
  CHALLENGE_RESPONSE_NOT_SUPPORTED: "CHALLENGE_RESPONSE_NOT_SUPPORTED",
} as const;

/**
 * An object containing error codes related to claiming issues.
 *
 * @enum {string}
 */
const ClaimErrorCodes = {
  /** Error code indicating the claim URL is not configured. */
  CLAIM_URL_NOT_CONFIGURED: "CLAIM_URL_NOT_CONFIGURED",
  /** Error code indicating claiming start failed. */
  CLAIM_START_FAILED: "CLAIM_START_FAILED",
  /** Error code indicating claiming was aborted. */
  CLAIM_ABORTED: "CLAIM_ABORTED",
  /** Error code indicating claiming API call failed. */
  CLAIM_API_FAILED: "CLAIM_API_FAILED",
  /** Error code indicating CSR retrieval failed. */
  CSR_RETRIEVAL_FAILED: "CSR_RETRIEVAL_FAILED",
  /** Error code indicating certificate send failed. */
  CERTIFICATE_SEND_FAILED: "CERTIFICATE_SEND_FAILED",
} as const;

/**
 * An object containing error codes related to file operations.
 *
 * @enum {string}
 */
const FileErrorCodes = {
  /** Error code indicating that the requested file was not found. */
  FILE_NOT_FOUND: "FILE_NOT_FOUND",
  /** Error code indicating that no download URL is available. */
  NO_DOWNLOAD_URL: "NO_DOWNLOAD_URL",
  /** Error code indicating that the S3 upload request failed. */
  S3_UPLOAD_FAILED: "S3_UPLOAD_FAILED",
  /** Error code indicating that the S3 download request failed. */
  S3_DOWNLOAD_FAILED: "S3_DOWNLOAD_FAILED",
} as const;

/**
 * An object containing claiming progress messages.
 */
const ClaimProgressMessages = {
  /** Message indicating claiming start. */
  CLAIM_STARTING: "Starting assisted claiming...",
  /** Message indicating claim start request sent. */
  CLAIM_START_SENT: "Claim start request sent to device.",
  /** Message indicating device info received. */
  DEVICE_INFO_RECEIVED: "Device info received.",
  /** Message indicating claim init API call. */
  CLAIM_INIT_API: "Sending device info to cloud...",
  /** Message indicating claim init sent to device. */
  CLAIM_INIT_SENT: "Claim init sent to device.",
  /** Message indicating CSR retrieval. */
  CSR_RETRIEVING: "Retrieving CSR from device...",
  /** Message indicating CSR received. */
  CSR_RECEIVED: "CSR received from device.",
  /** Message indicating verify API call. */
  CLAIM_VERIFY_API: "Sending CSR to cloud for verification...",
  /** Message indicating certificate received. */
  CERTIFICATE_RECEIVED: "Certificate received from cloud.",
  /** Message indicating certificate being sent to device. */
  CERTIFICATE_SENDING: "Sending certificate to device...",
  /** Message indicating claiming completed successfully. */
  CLAIM_SUCCESS: "Assisted claiming completed successfully.",
  /** Message indicating claiming failed. */
  CLAIM_FAILED: "Assisted claiming failed.",
} as const;

/**
 * An object containing error codes related to permission issues.
 *
 * @enum {string}
 */
const AppPermissionErrorCodes = {
  /** Error code indicating the BLE permission is not granted. */
  BLE_PERMISSION_NOT_GRANTED: "BLE_PERMISSION_NOT_GRANTED",
  /** Error code indicating the location permission is not granted. */
  LOCATION_PERMISSION_NOT_GRANTED: "LOCATION_PERMISSION_NOT_GRANTED",
} as const;

/**
 * An object containing service types.
 *
 * @enum {string}
 */
const ServiceType = {
  /** Represents the ESP local control TCP service type. */
  ESP_LOCAL_CTRL_TCP: "_esp_local_ctrl._tcp.",
} as const;

/**
 * An object containing protocol types.
 *
 * @enum {string}
 */
const ProtocolType = {
  /** Represents the DNS-SD protocol type. */
  PROTOCOL_DNS_SD: "PROTOCOL_DNS_SD",
} as const;

/**
 * An object containing status messages.
 *
 * @enum {string}
 */
const StatusMessage = {
  /** Represents a success status. */
  SUCCESS: "success",
  /** Represents a confirmed status. */
  CONFIRMED: "confirmed",
  /** Represents a timed out status. */
  TIMEDOUT: "timedout",
} as const;

/** The default REST API version. */
const DEFAULT_REST_API_VERSION = "v1";

/**
 * An object containing ESP service types.
 *
 * @enum {string}
 */
const ESPServiceType = {
  /** Represents the local control service type. */
  LOCAL_CONTROL: "esp.service.local_control",
  /** Represents the time service type. */
  TIME: "esp.service.time",
} as const;

/**
 * An object containing ESP service parameter types.
 */
const ESPServiceParamType = {
  /** Represents the local control parameter type. */
  LOCAL_CONTROL: {
    /** Represents the type parameter. */
    TYPE: "esp.param.local_control_type",
    /** Represents the POP parameter. */
    POP: "esp.param.local_control_pop",
    /** Represents the username parameter (sec2). */
    USERNAME: "esp.param.local_control_username",
  },
  /** Represents the time service parameter type. */
  TIME: {
    /** Represents the timezone parameter. */
    TIMEZONE: "esp.param.tz",
  },
} as const;

/**
 * Provision type for device provisioning flow.
 * chal_resp = challenge-response flow (initiate → send challenge → verify → set credentials)
 */
const ProvisionType = {
  /** MQTT flow: cloud_user_assoc, then adapter provision, then node mapping poll. */
  MQTT: "mqtt",
  /** Challenge-response flow (default): initiate, send challenge to device, verify, set network credentials. */
  CHAL_RESP: "chal_resp",
} as const;

/**
 * An object containing ESP provisioning progress messages.
 * Challenge-response messages align with esp-rmng-app-sdk-ts for app UI compatibility.
 */
const ESPProvProgressMessages = {
  /** Message indicating the start of user device association. */
  START_ASSOCIATION: "Starting user device association...",
  /** Message indicating the association config request creation. */
  ASSOCIATION_CONFIG_CREATED: "Association config request created.",
  /** Message indicating the sending of association config request. */
  SENDING_ASSOCIATION_CONFIG:
    "Sending association config request to 'cloud_user_assoc' endPoint.",
  /** Message indicating the successful sending of association config request. */
  ASSOCIATION_CONFIG_SENT:
    "Association config request sent successfully to 'cloud_user_assoc' endPoint.",
  /** Message indicating the successful device provisioning. */
  DEVICE_PROVISIONED: "Succeed device provisioning",
  /** Message indicating the successful user node mapping. */
  USER_NODE_MAPPING_SUCCEED: "User node mapping succeed",
  /** Message indicating the decoding of response data. */
  DECODING_RESPONSE_DATA: "Decoding response data",
  /** Message indicating the successful decoding of NodeId from response data. */
  DECODED_NODE_ID: "Decoded NodeId from response data successfully",
  /** Message indicating the node timeZone setup process initiation. */
  INITIATING_NODE_TIMEZONE_SETUP: "Initiating node timezone setup",
  /** Message indicating the setting of node timeZone. */
  SETTING_NODE_TIMEZONE: "Setting node timezone",
  /** Message indicating the successful node timeZone setup. */
  NODE_TIMEZONE_SETUP_SUCCEED: "Node timezone setup succeed",
  /** Message indicating initiating node association on server (challenge-response). */
  INITIATING_NODE_ASSOCIATION: "Initiating node association...",
  /** Message indicating sending challenge to device (challenge-response). */
  SENDING_CHALLENGE_TO_DEVICE: "Sending challenge to device...",
  /** Message indicating verifying node association on server (challenge-response). */
  VERIFYING_NODE_ASSOCIATION: "Verifying node association...",
  /** Message indicating setting network credentials (challenge-response). */
  SETTING_NETWORK_CREDENTIALS: "Setting network credentials...",
} as const;

/** Represents the labels for the custom errors. */
const ErrorLabels = {
  ESPAPICallValidationError: "ESPAPICallValidationError",
  ESPConfigError: "ESPConfigError",
  ESPProvError: "ESPProvError",
  ESPClaimError: "ESPClaimError",
  ESPTokenError: "ESPTokenError",
  ESPStorageAdapterError: "ESPStorageAdapterError",
  ESPValidationError: "ESPValidationError",
  ESPAppPermissionError: "ESPAppPermissionError",
  ESPFileNotFoundError: "ESPFileNotFoundError",
  ESPFileUploadError: "ESPFileUploadError",
  ESPFileDownloadError: "ESPFileDownloadError",
} as const;

/** Represents the HTTP status codes */
const HTTPStatusCodes = {
  UNAUTHORIZED: 401,
} as const;

/**
 * Constant object storing additional info descriptions.
 */
const AdditionalInfo = {
  /** Additional info for the user to login again on unauthorized calls */
  AUTHENTICATION_REQUIRED: "Please login again or re-authenticate",
} as const;

/**
 * An object containing regular expression patterns used for string validation.
 */
const ValidationPatterns = {
  /** Represents the timezone pattern. */
  TIMEZONE: /^[^\s\/]+\/[^\s\/]+$/,
} as const;

/**
 * An object containing keys used as dynamic fields.
 */
const Keys = {
  /** Key for timezone. */
  TIMEZONE: "timeZone",
  /** Key for geo coordinates. */
  GEO_COORDINATES: "geoCoordinates",
} as const;

/**
 * An array containing the types of parameters that are compatible with [simple] time series data.
 */
const TSCompatibleParamTypes = ["float", "int", "bool", "string"];

/**
 * An array containing the types of parameters that are compatible with simple time series data.
 */
const SimpleTSCompatibleParamTypes = [
  "float",
  "int",
  "bool",
  "string",
  "object",
  "array",
];

/**
 * An array containing the types of parameters that support simple time series aggregates.
 */
const SimpleTSAggregatableParamTypes = ["float", "int"];

/**
 * An array containing the aggregation methods supported for bool and string data types.
 */
const TSLimitedDataTypeCompatibleAggregates = ["raw", "latest", "count"];

/**
 * An array containing the types of parameters that only support a limited set of aggregation methods.
 */
const TSLimitedAggregateParamTypes = ["bool", "string"];

/**
 * An array containing the types of parameters that support differential calculations.
 */
const TSDifferentialCompatibleParamTypes = ["float", "int"];

/**
 * An object containing parameter property types.
 */
const ParamProperties = {
  /** Property indicating that the parameter supports simple time series data. */
  SIMPLE_TS: "simple_ts",
  /** Property indicating that the parameter supports time series data. */
  TS: "time_series",
} as const;

/**
 * An object containing locale settings.
 */
const Locale = {
  /** Default locale for date formatting */
  DEFAULT: "en-US",
} as const;

/**
 * An object containing time series data related constants.
 */
const TSDataConstants = {
  /** Minimum number of records that can be requested */
  MIN_RESULT_COUNT: 1,
  /** Maximum number of records that can be requested */
  MAX_RESULT_COUNT: 200,
  /** Minimum number of intervals that can be requested */
  MIN_INTERVALS: 1,
  /** Maximum number of records that can be requested in an aggregates range query */
  MAX_AGGREGATES_RESULT_COUNT: 100,
  /** Query type value for simple time series aggregates requests */
  AGGREGATES_QUERY_TYPE: "aggregates",
} as const;

/**
 * Regular expression for validating simple time series aggregates date values.
 * Accepts `YYYY-MM-DD` with an optional `THH` hour suffix.
 */
const SimpleTSAggregatesDatePattern = /^\d{4}-\d{2}-\d{2}(T([01]\d|2[0-3]))?$/;

/**
 * Regular expression detecting the hour suffix (`THH`) in an aggregates date value.
 */
const SimpleTSAggregatesHourSuffixPattern = /T([01]\d|2[0-3])$/;

/**
 * An object containing assume role related constants.
 */
const AssumeRoleConstants = {
  /** Maximum number of node IDs that can be provided in an assume role request */
  MAX_NODE_IDS: 5,
  /** Maximum number of group IDs that can be provided in an assume role request */
  MAX_GROUP_IDS: 5,
} as const;

/**
 * An object containing command-response framework limits.
 */
const CommandResponseConstants = {
  /** Maximum command id (0–65535 inclusive). */
  MAX_CMD_ID: 65535,
  /** Maximum command data length in characters (64KB). */
  MAX_DATA_LENGTH: 65536,
  /** Minimum timeout in seconds (excluding `-1` for no timeout). */
  MIN_TIMEOUT_SECONDS: 1,
  /** Maximum timeout in seconds (30 days). */
  MAX_TIMEOUT_SECONDS: 2592000,
  /** Maximum number of node ids per send-command request. */
  MAX_NODE_IDS: 25,
} as const;

/**
 * An object containing user file upload limits.
 */
const FileConstants = {
  /** Maximum file name length in characters. */
  MAX_FILE_NAME_LENGTH: 100,
  /** Maximum file size in bytes (10 MB). */
  MAX_FILE_SIZE_BYTES: 10 * 1024 * 1024,
  /** Entity type requiring entity id on upload request. */
  OTA_IMAGE_ENTITY_TYPE: "ota_image",
} as const;

/**
 * An object containing file upload progress messages.
 */
const ESPFileUploadProgressMessages = {
  /** Message indicating the upload request is being created. */
  CREATING_REQUEST: "Creating upload request",
  /** Message indicating bytes are being uploaded to S3. */
  UPLOADING: "Uploading to S3",
  /** Message indicating the upload is being confirmed. */
  CONFIRMING: "Confirming upload",
} as const;

/**
 * An object containing field names used in API responses.
 */
const APIResponseFields = {
  /** Key for the MQTT host field. */
  MQTT_HOST: "mqtt_host",
} as const;

/**
 * An object containing API request fields.
 */
const APIRequestFields = {
  /** Key for the identity provider. */
  IDENTITY_PROVIDER_KEY: "identity_provider",
  /** Key for the redirect URI. */
  REDIRECT_URI_KEY: "redirect_uri",
  /** Key for the client ID. */
  CLIENT_ID_KEY: "client_id",
  /** Key for the response type. */
  RESPONSE_TYPE_KEY: "response_type",
  /** Value for the response type. */
  OAUTH_CODE_RESPONSE_TYPE: "code",
  /** Key for the OAuth authorization code. */
  OAUTH_CODE_KEY: "code",
  /** Key for the grant type. */
  GRANT_TYPE_KEY: "grant_type",
  /** Value for the grant type. */
  OAUTH_CODE_GRANT_TYPE: "authorization_code",
  /** Key for the content type. */
  CONTENT_TYPE_KEY: "content-type",
  /** Value for the content type. */
  URL_ENCODED_CONTENT_TYPE: "application/x-www-form-urlencoded",
  /** Key for the WeChat token-only exchange flag. */
  WECHAT_TOKEN_ONLY_KEY: "wechat_token_only",
  /** Value enabling the WeChat token-only exchange. */
  WECHAT_TOKEN_ONLY_VALUE: "true",
} as const;

/**
 * Maps the {@link ESPIdProvider} names used by `loginWithOauth` onto the
 * {@link ESPFederatedProvider} path segments used by native federated sign-in.
 *
 * A provider absent from this map has no native path, so `loginWithOauth`
 * always uses the browser flow for it — which is why WeChat and GitHub are not
 * listed.
 */
const FEDERATED_PROVIDER_BY_ID_PROVIDER: Readonly<
  Partial<Record<ESPIdProvider | string, ESPFederatedProvider>>
> = Object.freeze({
  [ESPIdProvider.GOOGLE]: ESPFederatedProvider.GOOGLE,
  [ESPIdProvider.SIGN_IN_WITH_APPLE]: ESPFederatedProvider.APPLE,
});

/**
 * Subscription channel IDs.
 * Base SDK defines NOTIFICATION channel.
 * Other SDKs (Matter, BLE, etc.) can add their channel IDs here.
 */
const SubscriptionChannelIds = {
  /** Notification subscription channel ID (Base SDK). */
  NOTIFICATION: "notification",
} as const;

export {
  BleControlEndpoint,
  BleControlConstants,
  HTTPMethods,
  APIEndpoints,
  StorageKeys,
  ValidationErrorCodes,
  StorageAdapterErrorCodes,
  ConfigErrorCodes,
  APICallValidationErrorCodes,
  APIOperations,
  TokenErrorCodes,
  Endpoint,
  ProvisionType,
  ProvErrorCodes,
  AppPermissionErrorCodes,
  FileErrorCodes,
  ServiceType,
  ProtocolType,
  StatusMessage,
  DEFAULT_REST_API_VERSION,
  ESPServiceType,
  ESPServiceParamType,
  ESPProvProgressMessages,
  ErrorLabels,
  HTTPStatusCodes,
  AdditionalInfo,
  ValidationPatterns,
  Keys,
  TSCompatibleParamTypes,
  SimpleTSCompatibleParamTypes,
  SimpleTSAggregatableParamTypes,
  TSLimitedDataTypeCompatibleAggregates,
  TSLimitedAggregateParamTypes,
  TSDifferentialCompatibleParamTypes,
  SimpleTSAggregatesDatePattern,
  SimpleTSAggregatesHourSuffixPattern,
  ParamProperties,
  Locale,
  TSDataConstants,
  AssumeRoleConstants,
  CommandResponseConstants,
  APIResponseFields,
  APIRequestFields,
  FEDERATED_PROVIDER_BY_ID_PROVIDER,
  FileConstants,
  ESPFileUploadProgressMessages,
  SubscriptionChannelIds,
  // Claiming related exports
  RMakerCapabilities,
  ChallengeResponseValidationErrors,
  ClaimCapabilities,
  ClaimNodePolicies,
  ClaimErrorCodes,
  ClaimProgressMessages,
};
