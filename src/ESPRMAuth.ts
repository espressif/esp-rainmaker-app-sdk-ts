/*
 * SPDX-FileCopyrightText: 2025 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * The `ESPRMAuth` class provides comprehensive authentication functionality for users.
 * It includes methods for account sign-up, login, password management, OTP-based authentication,
 * and OAuth-based login flows. Key features include:
 *
 * - **Sign-Up Process**: Methods to send sign-up codes and confirm user registration.
 * - **Password Management**: Support for password recovery, setting new passwords, and login with credentials.
 * - **OTP-Based Login**: Methods to request and validate OTPs for secure access.
 * - **OAuth Authentication**: Support for initiating and completing login using OAuth codes.
 * - **Federated Sign-In**: Support for exchanging a provider issued ID token, obtained natively, for RainMaker session tokens.
 * - **Session Management**: Provides functionality to fetch details of the currently logged-in user.
 *
 * This class simplifies the integration of authentication mechanisms in applications
 * built on the ESP RainMaker ecosystem.
 */
export class ESPRMAuth {}
