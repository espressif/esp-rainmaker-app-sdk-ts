/*
 * SPDX-FileCopyrightText: 2025 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Contains error messages related to configuration issues.
 *
 * These messages are used to provide descriptive errors when
 * configuration validations fail in the ESPRMAuth instance.
 */
const configErrorMessages = {
  /** Error message indicating that the SDK is not configured. */
  SDK_NOT_CONFIGURED: "ESPRMBase is not configured yet",
  /** Error message indicating that the config must be a non-null object. */
  INVALID_CONFIG_OBJECT:
    "Configuration Error: Config must be a non-null object.",
  /** Error message indicating that the base URL is invalid or empty. */
  INVALID_BASE_URL:
    "Configuration Error: BaseUrl must be a non-empty valid URL string.",
  /** Error message indicating that the claim base URL is invalid or empty. */
  INVALID_CLAIM_BASE_URL:
    "Configuration Error: claimUrl must be a non-empty valid URL string if provided.",
  /** Error message indicating that the auth URL is invalid or empty. */
  INVALID_AUTH_URL:
    "Configuration Error: AuthUrl must be a non-empty valid URL string if provided.",
  /** Error message indicating that a redirect URL is required when auth URL is provided. */
  REDIRECT_URL_REQUIRED:
    "Configuration Error: RedirectUrl is required when authUrl is provided.",
  /** Error message indicating that the redirect URL is invalid or empty when auth URL is provided. */
  INVALID_REDIRECT_URL:
    "Configuration Error: RedirectUrl must be a non-empty valid URL string when authUrl is provided.",
  /** Error message indicating that the client ID is required when auth URL is provided. */
  CLIENT_ID_REQUIRED:
    "Configuration Error: ClientId is required and cannot be empty when authUrl is provided.",
  /** Error message indicating that the transport mode is invalid. */
  INVALID_TRANSPORT_MODE:
    "Configuration Error: Invalid transport mode. Please provide a valid transport mode",
};

/**
 * Contains validation error messages for user authentication.
 *
 * These messages are used to inform users about missing or invalid
 * parameters during the authentication process.
 */
const validationErrorMessages = {
  /** Error message indicating that the password is required. */
  MISSING_LOGIN_PASSWORD: "Validation Error: Password is required.",
  /** Error message indicating that the session token is missing. */
  MISSING_LOGIN_REQUEST_SESSION_TOKEN:
    "Validation Error: Session token is required. Please use the requestLoginOTP method to get it.",
  /** Error message indicating that the verification code is missing. */
  MISSING_LOGIN_REQUEST_VERIFICATION_CODE:
    "Validation Error: Verification code is required. Please use the requestLoginOTP method to obtain verification code at mentioned username",
};

/**
 * Contains error messages related to storage adapter issues.
 *
 * These messages inform users about potential issues with storage
 * adapter configurations, especially in unsupported environments.
 */
const storageAdapterErrorMessages = {
  /** Error message indicating that the default storage adapter API is unsupported. */
  UNSUPPORTED_DEFAULT_STORAGE_ADAPTER_API:
    "ESPStorageAdapterError: It seems like your environment doesn't support window.localstorage, you can define your own storage adapter while configuring the ESPRMBase instance. Please refer docs for more information.",
};

/**
 * Contains validation error messages for API calls.
 *
 * These messages are used to inform users when required API parameters
 * are missing or invalid.
 */
const apiCallValidationErrorMessages = {
  /** Error message indicating that the group ID is missing. */
  MISSING_GROUP_ID: "ESPAPICallValidationError: Group ID is required.",
  /** Error message indicating that the group name is missing. */
  MISSING_GROUP_NAME: "ESPAPICallValidationError: Group Name is required.",
  /** Error message indicating that the node list is missing. */
  MISSING_NODE_LIST: "ESPAPICallValidationError: Node list is required.",
  /** Error message indicating that the node ID is missing. */
  MISSING_NODE_ID: "ESPAPICallValidationError: Node ID is required.",
  /** Error message indicating that the secret key is missing. */
  MISSING_SECRET_KEY: "ESPAPICallValidationError: Secret key is required.",
  /** Error message indicating that update information for the group is missing. */
  MISSING_GROUP_UPDATE_INFO:
    "ESPAPICallValidationError: Missing update information for the group.",
  /** Error message indicating that device token or endpoint is missing for delete endpoint operation. */
  MISSING_DELETE_ENDPOINT_PARAMS:
    "ESPAPICallValidationError: Missing deviceToken or endpoint. Please provide any one of them to delete endpoint",
  /** Error message indicating that a device list refresh is required. */
  DEVICE_LIST_REFRESH_REQUIRED:
    "ESPAPICallValidationError: Please refresh the device list.",
  /** Error message indicating that a node is unreachable. */
  NODE_UNREACHABLE:
    "ESPAPICallValidationError: Node is unreachable. Please check the connection.",
  /** Error message indicating that a event type is invalid. */
  INVALID_EVENT_TYPE:
    "ESPAPICallValidationError: Invalid event type. Please provide a valid event type.",
  /** Error message indicating that the base URL is missing. */
  MISSING_BASE_URL: "ESPAPICallValidationError: Base URL is required.",
  MISSING_BLE_DEVICE_NAME:
    "ESPAPICallValidationError: BLE device name is required for ble transport.",
  /** Error message indicating that the timezone string format is invalid. */
  INVALID_TIMEZONE_FORMAT:
    "ESPAPICallValidationError: Invalid timezone format. Please provide a valid timezone string like 'Asia/Kolkata'",
  /** Error message indicating that the time service is not available. */
  TIME_SERVICE_NOT_AVAILABLE:
    "ESPAPICallValidationError: Time service is not available for the node.",
  /** Error message indicating that the timezone parameter is not available. */
  TIMEZONE_PARAM_NOT_AVAILABLE:
    "ESPAPICallValidationError: Timezone parameter is not available for the node.",
  /** Error message indicating that the OTA job ID is missing. */
  MISSING_OTA_JOB_ID:
    "ESPAPICallValidationError: OTA job ID is required and cannot be empty.",
  /** Error message indicating that the parameter does not support simple time series data. */
  INVALID_SIMPLE_TS_PARAMETER:
    "ESPAPICallValidationError: Parameter does not support simple time series data.",
  /** Error message indicating that the parameter does not support time series data. */
  INVALID_TS_PARAMETER:
    "ESPAPICallValidationError: Parameter does not support time series data.",
  /** Error message indicating invalid data type for time series data. */
  INVALID_TS_DATA_TYPE:
    "ESPAPICallValidationError: Invalid data type. Must be one of: float, int, bool, string.",
  /** Error message indicating that both numIntervals and startTime/endTime are provided. */
  INVALID_TS_PARAMETER_MIXED:
    "ESPAPICallValidationError: Cannot specify both numIntervals and startTime/endTime. Use either numIntervals or startTime/endTime.",
  /** Error message indicating missing timestamp in time series request. */
  MISSING_TS_TIMESTAMP:
    "ESPAPICallValidationError: Both startTime and endTime are required.",
  /** Error message indicating invalid time range in time series request. */
  INVALID_TS_TIME_RANGE:
    "ESPAPICallValidationError: startTime must be less than endTime.",
  /** Error message indicating invalid result count in time series request. */
  INVALID_TS_RESULT_COUNT:
    "ESPAPICallValidationError: resultCount cannot be greater than 200.",
  /** Error message indicating invalid timestamp in time series request. */
  INVALID_TS_TIMESTAMP:
    "ESPAPICallValidationError: Invalid timestamp. Timestamp must be a integer representing unix epoch time in seconds.",
  /** Error message indicating that the node reference is no longer valid. */
  INVALID_NODE_REFERENCE:
    "ESPAPICallValidationError: Node reference is no longer valid. Please refresh the node list.",
  /** Error message for invalid time series interval. */
  INVALID_TS_INTERVAL:
    "ESPAPICallValidationError: numIntervals must be greater than 0",
  /** Error message for invalid time series aggregation interval. */
  INVALID_TS_AGGREGATION_INTERVAL:
    "ESPAPICallValidationError: Invalid aggregation interval. Must be one of: minute, hour, day, week, month, year",
  /** Error message for invalid time series aggregation. */
  INVALID_TS_AGGREGATION:
    "ESPAPICallValidationError: Invalid aggregation method. Must be one of: raw, latest, min, max, count, avg, sum",
  /** Error message for invalid time series week start. */
  INVALID_TS_WEEK_START:
    "ESPAPICallValidationError: Invalid week start. Must be one of: Sunday, Monday, Tuesday, Wednesday, Thursday, Friday, Saturday",
  /** Error message for invalid time series differential. */
  INVALID_TS_DIFFERENTIAL:
    "ESPAPICallValidationError: Differential is only supported for float and int data types",
  /** Error message for invalid time series reset on negative. */
  INVALID_TS_RESET_ON_NEGATIVE:
    "ESPAPICallValidationError: resetOnNegative can only be used when differential is true",
  /** Error message for invalid time series timezone. */
  INVALID_TS_TIMEZONE:
    "ESPAPICallValidationError: Invalid timezone. Must be a valid IANA timezone name",
  /** Error message for missing aggregation interval in time series request when aggregate is provided. */
  MISSING_TS_AGGREGATION_INTERVAL:
    "ESPAPICallValidationError: Aggregation interval is required when aggregate is provided",
  /** Error message for aggregation method not supported for the parameter's data type. */
  INVALID_TS_AGGREGATION_FOR_DATA_TYPE:
    "ESPAPICallValidationError: Only raw, latest and count aggregation methods are supported for bool and string data types",
  /** Error message for latest aggregation method not supported for the given aggregation interval. */
  INVALID_TS_LATEST_AGGREGATION_INTERVAL:
    "ESPAPICallValidationError: The latest aggregation method is not supported with month or year aggregation intervals",
  /** Error message for invalid data type for simple time series data. */
  INVALID_SIMPLE_TS_DATA_TYPE:
    "ESPAPICallValidationError: Invalid data type. Must be one of: float, int, bool, string, object, array.",
  /** Error message for data type not supporting simple time series aggregates. */
  INVALID_SIMPLE_TS_AGG_DATA_TYPE:
    "ESPAPICallValidationError: Aggregates are only supported for float and int data types",
  /** Error message for invalid aggregation window in simple time series aggregates request. */
  INVALID_SIMPLE_TS_AGG_WINDOW:
    "ESPAPICallValidationError: Invalid aggregation window. Must be one of: hourly, daily, weekly, monthly",
  /** Error message for missing aggregation window in simple time series aggregates range request. */
  MISSING_SIMPLE_TS_AGG_WINDOW:
    "ESPAPICallValidationError: window is required when startDate and endDate are provided",
  /** Error message for invalid date in simple time series aggregates request. */
  INVALID_SIMPLE_TS_AGG_DATE:
    "ESPAPICallValidationError: Invalid date. Must be in YYYY-MM-DD format; the YYYY-MM-DDTHH format is only allowed for the hourly window",
  /** Error message for invalid date range in simple time series aggregates request. */
  INVALID_SIMPLE_TS_AGG_DATE_RANGE:
    "ESPAPICallValidationError: Invalid date range. Provide either date, or both startDate and endDate with startDate not after endDate",
  /** Error message for invalid result count in simple time series aggregates request. */
  INVALID_SIMPLE_TS_AGG_RESULT_COUNT:
    "ESPAPICallValidationError: resultCount cannot be greater than 100 for aggregates range queries",
  /** Error message indicating that the automation name is missing. */
  MISSING_AUTOMATION_NAME:
    "ESPAPICallValidationError: Automation name is required.",
  /** Error message indicating that automation events are missing. */
  MISSING_AUTOMATION_EVENTS:
    "ESPAPICallValidationError: At least one event is required for automation.",
  /** Error message indicating that automation actions are missing. */
  MISSING_AUTOMATION_ACTIONS:
    "ESPAPICallValidationError: At least one action is required for automation.",
  /** Error message indicating that the latitude is missing. */
  MISSING_LATITUDE: "ESPAPICallValidationError: Latitude is required.",
  /** Error message indicating that the longitude is missing. */
  MISSING_LONGITUDE: "ESPAPICallValidationError: Longitude is required.",
  /** Error message indicating that geographical coordinates are missing. */
  MISSING_GEO_COORDINATES:
    "ESPAPICallValidationError: Location is required for daylight-based automation. Please either provide location in the automation details or set it using setGeoCoordinates API.",
  /** Error message indicating that geographical coordinates are invalid. */
  INVALID_GEO_COORDINATES:
    "ESPAPICallValidationError: Invalid geographical coordinates format in user's custom data.",
  /** Error message indicating that the automation ID is missing. */
  MISSING_AUTOMATION_ID:
    "ESPAPICallValidationError: Automation ID is required.",
  /** Error message indicating that automation update details are missing. */
  MISSING_AUTOMATION_UPDATE_DETAILS:
    "Automation update details are required. Please provide at least one field to update.",
  /** Error message indicating that the oauth adapter is missing. */
  MISSING_OAUTH_ADAPTER:
    "ESPAPICallValidationError: Oauth adapter is missing. Please set oauth adapter using ESPRMBase.setOauthAdapter method first",
  /** Error message indicating that the identity provider is missing. */
  MISSING_IDENTITY_PROVIDER:
    "ESPAPICallValidationError: Identity provider is required. Please provide a valid identity provider.",
  /** Error message indicating that the auth URL is missing. */
  MISSING_AUTH_URL:
    "ESPAPICallValidationError: Auth URL is required. Please provide a valid auth URL.",
  /** Error message indicating that the redirect URL is missing. */
  MISSING_REDIRECT_URL:
    "ESPAPICallValidationError: Redirect URL is required. Please provide a valid redirect URL.",
  /** Error message indicating that the client ID is missing. */
  MISSING_CLIENT_ID:
    "ESPAPICallValidationError: Client ID is required. Please provide a valid client ID.",
  /** Error message indicating that the oauth code is missing. */
  MISSING_OAUTH_CODE:
    "ESPAPICallValidationError: OAuth code is required. Please provide a valid OAuth authorization code.",
  /** Error message indicating that the federated identity provider is missing. */
  MISSING_FEDERATED_PROVIDER:
    "ESPAPICallValidationError: Federated identity provider is required. Please provide a valid provider, for example ESPFederatedProvider.GOOGLE.",
  /** Error message indicating that the provider issued ID token is missing. */
  MISSING_PROVIDER_ID_TOKEN:
    "ESPAPICallValidationError: Provider ID token is required. Please provide the ID token obtained from the provider SDK.",
  /** Error message indicating that the parameter value is invalid. */
  INVALID_PARAMETER_VALUE:
    "ESPAPICallValidationError: Invalid parameter value. Please refer to the validStrings property of the parameter to get the valid string values.",
  /** Error message indicating that the custom parameter name is missing. */
  MISSING_CUSTOM_PARAM_NAME:
    "ESPAPICallValidationError: Custom parameter name is required.",
  /** Error message indicating that the custom parameter data type is missing. */
  MISSING_CUSTOM_PARAM_DATA_TYPE:
    "ESPAPICallValidationError: Custom parameter data type is required.",
  /** Error message indicating that the number of node IDs exceeds the maximum allowed (5). */
  INVALID_ASSUME_ROLE_NODE_IDS_COUNT:
    "ESPAPICallValidationError: Maximum 5 node IDs are allowed.",
  /** Error message indicating that the number of group IDs exceeds the maximum allowed (5). */
  INVALID_ASSUME_ROLE_GROUP_IDS_COUNT:
    "ESPAPICallValidationError: Maximum 5 group IDs are allowed.",
  /** Error message indicating that an invalid user role was provided. */
  INVALID_ASSUME_ROLE_USER_ROLE:
    "ESPAPICallValidationError: Invalid user role. Only 'mqtt' and 'videostream' are supported.",
  /** Error message indicating that both group_ids and node_ids are provided when only one is allowed. */
  INVALID_ASSUME_ROLE_PARAMS:
    "ESPAPICallValidationError: Only one of group_ids or node_ids can be provided, not both.",
  /** Error message indicating that node_ids is required for videostream role. */
  MISSING_ASSUME_ROLE_NODE_IDS_FOR_VIDEOSTREAM:
    "ESPAPICallValidationError: node_ids is required when user_role is 'videostream'.",
  /** Error message indicating an invalid command ID. */
  INVALID_COMMAND_ID:
    "ESPAPICallValidationError: Command ID is required and must be an integer between 0 and 65535.",
  /** Error message indicating invalid command timeout. */
  INVALID_COMMAND_TIMEOUT:
    "ESPAPICallValidationError: Timeout must be -1 or an integer between 1 and 2592000 seconds.",
  /** Error message indicating invalid node_ids count for send command. */
  INVALID_COMMAND_NODE_IDS:
    "ESPAPICallValidationError: Between 1 and 25 unique node IDs are required.",
  /** Error message indicating duplicate node_ids in send command request. */
  DUPLICATE_COMMAND_NODE_IDS:
    "ESPAPICallValidationError: node_ids must be a unique list.",
  /** Error message indicating command data exceeds maximum size. */
  COMMAND_DATA_TOO_LARGE:
    "ESPAPICallValidationError: Command data must not exceed 65536 characters.",
  /** Error message when neither requestId nor nodeId is provided for cancel. */
  CANCEL_MISSING_REQUIRED_PARAM:
    "ESPAPICallValidationError: At least one of requestId or nodeId must be provided to cancel a command-response request.",
  /** Error message when cmdId is provided without nodeId for cancel. */
  CANCEL_CMD_ID_REQUIRES_NODE_ID:
    "ESPAPICallValidationError: cmdId can only be used together with nodeId.",
  /** Error message indicating the file name is missing. */
  MISSING_FILE_NAME:
    "ESPAPICallValidationError: fileName is required for file upload.",
  /** Error message indicating the file name length is invalid. */
  INVALID_FILE_NAME:
    "ESPAPICallValidationError: fileName must be between 1 and 100 characters.",
  /** Error message indicating the entity type is missing. */
  MISSING_FILE_ENTITY_TYPE:
    "ESPAPICallValidationError: entityType is required for file upload.",
  /** Error message indicating the entity id is missing for ota_image uploads. */
  MISSING_FILE_ENTITY_ID:
    "ESPAPICallValidationError: entityId is required when entityType is ota_image.",
  /** Error message indicating the file content exceeds the maximum size. */
  FILE_TOO_LARGE:
    "ESPAPICallValidationError: File content must not exceed 10 MB.",
};

/**
 * Contains error messages related to token access issues.
 *
 * These messages are used to inform users when there is a problem with
 * the authentication tokens.
 */
const tokenErrorMessages = {
  /** Error message indicating that the access token is missing. */
  MISSING_ACCESS_TOKEN:
    "ESPTokenError: Access token is missing. User needs to authenticate.",
  /** Error message indicating that the refresh token is missing. */
  MISSING_REFRESH_TOKEN:
    "ESPTokenError: Refresh token is missing. Cannot renew access token.",
  /** Error message indicating that extending the session failed. */
  EXTEND_SESSION_FAILED: "ESPTokenError: Unable to extend session",
};

/**
 * Contains provisioning-related error messages.
 *
 * These messages are used to inform users about issues during the
 * device provisioning process.
 */
const provErrorMessages = {
  /** Error message indicating that the provisioning adapter is missing. */
  MISSING_PROV_ADAPTER:
    "ESPProvError: Provisioning adapter is missing. Please set provision adapter using setProvisioningAdapter method first",
  /** Error message indicating that the node ID is missing. */
  MISSING_NODE_ID: "ESPProvError: Failed to get nodeId.",
  /** Error message indicating that the ID token is missing. */
  MISSING_ID_TOKEN: "ESPProvError: Failed to fetch Id token",
  /** Error message indicating that device provisioning failed. */
  FAILED_PROV: "ESPProvError: Failed device provisioning",
  /** Error message indicating that user device association failed. */
  FAILED_USER_DEVICE_ASSOCIATION:
    "ESPProvError: Failed user device association",
  /** Error message indicating that creating a user node mapping request failed due to network issues. */
  FAILED_USER_NODE_MAPPING_REQUEST_CREATION:
    "ESPProvError: Failed to create user node mapping request due to some network failure",
  /** Error message indicating that the user device mapping cloud operation timed out. */
  FAILED_USER_NODE_MAPPING_CLOUD_TIMEOUT:
    "ESPProvError: Timed out user device mapping on cloud",
  /** Error message indicating that the provision type is not supported. */
  INVALID_PROVISION_TYPE: "ESPProvError: Provisioning type is not supported.",
  /** Error message indicating that the mapping response is invalid. */
  INVALID_MAPPING_RESPONSE:
    "ESPProvError: Invalid mapping response from server.",
  /** Error message indicating that the challenge response format is invalid. */
  INVALID_CHALLENGE_RESPONSE_FORMAT:
    "ESPProvError: Invalid challenge response format from device.",
  /** Error message indicating that verify node mapping failed. */
  VERIFY_NODE_MAPPING_FAILED: "ESPProvError: Verify node mapping failed.",
  /** Error message indicating that set network credentials failed. */
  SET_NETWORK_CREDENTIALS_FAILED:
    "ESPProvError: Failed to set network credentials on device.",
  /** Error message indicating that the challenge response is not supported. */
  CHALLENGE_RESPONSE_NOT_SUPPORTED:
    "ESPProvError: Device does not support challenge response capability.",
};

const appPermissionErrorMessages = {
  /** Error message indicating that the BLE permission is not granted. */
  BLE_PERMISSION_NOT_GRANTED:
    "ESPAppPermissionError: BLE permission is not granted. Please grant the permission to use BLE transport.",
  /** Error message indicating that the location permission is not granted. */
  LOCATION_PERMISSION_NOT_GRANTED:
    "ESPAppPermissionError: Location permission is not granted. Please grant the permission to use SoftAP transport.",
};

/**
 * Contains claiming-related error messages.
 *
 * These messages are used to inform users about issues during the
 * device claiming process.
 */
const claimErrorMessages = {
  /** Error message indicating that the claim URL is not configured. */
  CLAIM_URL_NOT_CONFIGURED:
    "ESPClaimError: Claim URL is not configured. Please provide claimUrl in ESPRMBase.configure() to use claiming.",
  /** Error message indicating that claiming start failed. */
  CLAIM_START_FAILED:
    "ESPClaimError: Failed to start the claiming process. Please check device connection and try again.",
  /** Error message indicating that claiming was aborted. */
  CLAIM_ABORTED: "ESPClaimError: Claiming process was aborted.",
  /** Error message indicating that claiming API call failed. */
  CLAIM_API_FAILED: "ESPClaimError: Failed to communicate with claiming API.",
  /** Error message indicating that CSR retrieval failed. */
  CSR_RETRIEVAL_FAILED:
    "ESPClaimError: Failed to retrieve CSR (Certificate Signing Request) from device.",
  /** Error message indicating that certificate send failed. */
  CERTIFICATE_SEND_FAILED:
    "ESPClaimError: Failed to send certificate to device.",
};

/**
 * Contains error messages related to file operations.
 *
 * These messages are used for file-not-found, file-upload, and file-download
 * failures. The message prefix matches the error label used to distinguish
 * the case.
 */
const fileErrorMessages = {
  /** Error message indicating that the requested file was not found. */
  FILE_NOT_FOUND: "ESPFileNotFoundError: File not found.",
  /** Error message indicating that no download URL is available. */
  NO_DOWNLOAD_URL: "ESPFileDownloadError: No download URL available.",
  /** Error message indicating that the S3 upload request failed. */
  S3_UPLOAD_FAILED: "ESPFileUploadError: S3 upload failed.",
  /** Error message indicating that the S3 download request failed. */
  S3_DOWNLOAD_FAILED: "ESPFileDownloadError: S3 download failed.",
};

const defaultErrorMessages = {
  /** Error message indicating that an unknown error occurred. */
  UNKNOWN_ERROR: "An unknown error occurred.",
  /** Error message indicating that an unknown error occurred during configuration. */
  CONFIGURATION_ERROR: "An unknown error occurred while configuring.",
  /** Error message indicating that an unknown error occurred during provision. */
  PROVISION_ERROR: "An unknown error occurred while provisioning.",
  /** Error message indicating that an unknown error occurred during claiming. */
  CLAIM_ERROR: "An unknown error occurred while claiming device.",
};

export {
  configErrorMessages,
  validationErrorMessages,
  storageAdapterErrorMessages,
  apiCallValidationErrorMessages,
  tokenErrorMessages,
  provErrorMessages,
  appPermissionErrorMessages,
  claimErrorMessages,
  fileErrorMessages,
  defaultErrorMessages,
};
