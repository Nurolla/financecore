package com.financecore.auth.controller;

import com.financecore.auth.dto.*;
import com.financecore.auth.service.AuthService;
import io.micrometer.core.annotation.Timed;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
@CrossOrigin(origins = {"http://localhost:3000", "http://localhost:3002"})
public class AuthController {

    private static final Logger logger = LoggerFactory.getLogger(AuthController.class);

    @Autowired
    private AuthService authService;

    @PostMapping("/register")
    @Timed(value = "auth.register", description = "Time taken to register user")
    public ResponseEntity<?> register(@Valid @RequestBody RegisterRequest request, HttpServletRequest httpRequest) {
        try {
            logger.info("User registration attempt: {}", request.getEmail());
            
            AuthResponse response = authService.register(request, getClientInfo(httpRequest));
            
            logger.info("User registered successfully: {}", request.getEmail());
            return ResponseEntity.status(HttpStatus.CREATED).body(response);
            
        } catch (Exception e) {
            logger.error("Registration failed for {}: {}", request.getEmail(), e.getMessage());
            return ResponseEntity.badRequest().body(Map.of(
                "error", "Registration failed",
                "message", e.getMessage(),
                "timestamp", System.currentTimeMillis()
            ));
        }
    }

    @PostMapping("/login")
    @Timed(value = "auth.login", description = "Time taken to login user")
    public ResponseEntity<?> login(@Valid @RequestBody LoginRequest request, 
                                  HttpServletRequest httpRequest, 
                                  HttpServletResponse httpResponse) {
        try {
            logger.info("Login attempt: {}", request.getEmail());
            
            AuthResponse response = authService.login(request, getClientInfo(httpRequest));
            
            // Set secure HTTP-only cookies for tokens
            authService.setSecureCookies(httpResponse, response.getAccessToken(), response.getRefreshToken());
            
            logger.info("User logged in successfully: {}", request.getEmail());
            return ResponseEntity.ok(response);
            
        } catch (Exception e) {
            logger.error("Login failed for {}: {}", request.getEmail(), e.getMessage());
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of(
                "error", "Authentication failed",
                "message", e.getMessage(),
                "timestamp", System.currentTimeMillis()
            ));
        }
    }

    @PostMapping("/refresh")
    @Timed(value = "auth.refresh", description = "Time taken to refresh token")
    public ResponseEntity<?> refresh(@Valid @RequestBody RefreshTokenRequest request,
                                   HttpServletRequest httpRequest,
                                   HttpServletResponse httpResponse) {
        try {
            String refreshToken = request.getRefreshToken();
            
            // If no token in request body, try to get from cookie
            if (refreshToken == null || refreshToken.isEmpty()) {
                refreshToken = authService.getTokenFromCookie(httpRequest, "refreshToken");
            }
            
            if (refreshToken == null || refreshToken.isEmpty()) {
                return ResponseEntity.badRequest().body(Map.of(
                    "error", "Refresh token required",
                    "message", "No refresh token provided",
                    "timestamp", System.currentTimeMillis()
                ));
            }
            
            AuthResponse response = authService.refreshToken(refreshToken, getClientInfo(httpRequest));
            
            // Update cookies with new tokens
            authService.setSecureCookies(httpResponse, response.getAccessToken(), response.getRefreshToken());
            
            logger.info("Token refreshed successfully for user: {}", response.getUser().getEmail());
            return ResponseEntity.ok(response);
            
        } catch (Exception e) {
            logger.error("Token refresh failed: {}", e.getMessage());
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of(
                "error", "Token refresh failed",
                "message", e.getMessage(),
                "timestamp", System.currentTimeMillis()
            ));
        }
    }

    @PostMapping("/logout")
    @Timed(value = "auth.logout", description = "Time taken to logout user")
    public ResponseEntity<?> logout(HttpServletRequest request, HttpServletResponse response) {
        try {
            String accessToken = authService.getTokenFromHeader(request);
            String refreshToken = authService.getTokenFromCookie(request, "refreshToken");
            
            authService.logout(accessToken, refreshToken);
            authService.clearSecureCookies(response);
            
            logger.info("User logged out successfully");
            return ResponseEntity.ok(Map.of(
                "message", "Logged out successfully",
                "timestamp", System.currentTimeMillis()
            ));
            
        } catch (Exception e) {
            logger.error("Logout failed: {}", e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(Map.of(
                "error", "Logout failed",
                "message", e.getMessage(),
                "timestamp", System.currentTimeMillis()
            ));
        }
    }

    @PostMapping("/forgot-password")
    @Timed(value = "auth.forgot_password", description = "Time taken to process forgot password")
    public ResponseEntity<?> forgotPassword(@Valid @RequestBody ForgotPasswordRequest request) {
        try {
            logger.info("Forgot password request: {}", request.getEmail());
            
            authService.forgotPassword(request.getEmail());
            
            // Always return success to prevent email enumeration
            return ResponseEntity.ok(Map.of(
                "message", "Password reset link sent to email if account exists",
                "timestamp", System.currentTimeMillis()
            ));
            
        } catch (Exception e) {
            logger.error("Forgot password failed for {}: {}", request.getEmail(), e.getMessage());
            // Don't expose internal errors
            return ResponseEntity.ok(Map.of(
                "message", "Password reset link sent to email if account exists",
                "timestamp", System.currentTimeMillis()
            ));
        }
    }

    @PostMapping("/reset-password")
    @Timed(value = "auth.reset_password", description = "Time taken to reset password")
    public ResponseEntity<?> resetPassword(@Valid @RequestBody ResetPasswordRequest request) {
        try {
            logger.info("Password reset attempt with token: {}", request.getToken().substring(0, 10) + "...");
            
            authService.resetPassword(request.getToken(), request.getNewPassword());
            
            logger.info("Password reset successfully");
            return ResponseEntity.ok(Map.of(
                "message", "Password reset successfully",
                "timestamp", System.currentTimeMillis()
            ));
            
        } catch (Exception e) {
            logger.error("Password reset failed: {}", e.getMessage());
            return ResponseEntity.badRequest().body(Map.of(
                "error", "Password reset failed",
                "message", e.getMessage(),
                "timestamp", System.currentTimeMillis()
            ));
        }
    }

    @GetMapping("/verify-email")
    @Timed(value = "auth.verify_email", description = "Time taken to verify email")
    public ResponseEntity<?> verifyEmail(@RequestParam String token) {
        try {
            logger.info("Email verification attempt with token: {}", token.substring(0, 10) + "...");
            
            authService.verifyEmail(token);
            
            logger.info("Email verified successfully");
            return ResponseEntity.ok(Map.of(
                "message", "Email verified successfully",
                "timestamp", System.currentTimeMillis()
            ));
            
        } catch (Exception e) {
            logger.error("Email verification failed: {}", e.getMessage());
            return ResponseEntity.badRequest().body(Map.of(
                "error", "Email verification failed",
                "message", e.getMessage(),
                "timestamp", System.currentTimeMillis()
            ));
        }
    }

    @PostMapping("/enable-mfa")
    @Timed(value = "auth.enable_mfa", description = "Time taken to enable MFA")
    public ResponseEntity<?> enableMFA(HttpServletRequest request) {
        try {
            String userId = authService.getUserIdFromToken(request);
            
            logger.info("MFA enable request for user: {}", userId);
            
            MFASetupResponse response = authService.enableMFA(userId);
            
            logger.info("MFA setup initiated for user: {}", userId);
            return ResponseEntity.ok(response);
            
        } catch (Exception e) {
            logger.error("MFA enable failed: {}", e.getMessage());
            return ResponseEntity.badRequest().body(Map.of(
                "error", "MFA setup failed",
                "message", e.getMessage(),
                "timestamp", System.currentTimeMillis()
            ));
        }
    }

    @PostMapping("/verify-mfa")
    @Timed(value = "auth.verify_mfa", description = "Time taken to verify MFA")
    public ResponseEntity<?> verifyMFA(@Valid @RequestBody VerifyMFARequest request, HttpServletRequest httpRequest) {
        try {
            String userId = authService.getUserIdFromToken(httpRequest);
            
            logger.info("MFA verification attempt for user: {}", userId);
            
            boolean isValid = authService.verifyMFA(userId, request.getCode());
            
            if (isValid) {
                logger.info("MFA verified successfully for user: {}", userId);
                return ResponseEntity.ok(Map.of(
                    "message", "MFA verified successfully",
                    "verified", true,
                    "timestamp", System.currentTimeMillis()
                ));
            } else {
                logger.warn("Invalid MFA code for user: {}", userId);
                return ResponseEntity.badRequest().body(Map.of(
                    "error", "Invalid MFA code",
                    "verified", false,
                    "timestamp", System.currentTimeMillis()
                ));
            }
            
        } catch (Exception e) {
            logger.error("MFA verification failed: {}", e.getMessage());
            return ResponseEntity.badRequest().body(Map.of(
                "error", "MFA verification failed",
                "message", e.getMessage(),
                "timestamp", System.currentTimeMillis()
            ));
        }
    }

    @PostMapping("/disable-mfa")
    @Timed(value = "auth.disable_mfa", description = "Time taken to disable MFA")
    public ResponseEntity<?> disableMFA(@Valid @RequestBody DisableMFARequest request, HttpServletRequest httpRequest) {
        try {
            String userId = authService.getUserIdFromToken(httpRequest);
            
            logger.info("MFA disable request for user: {}", userId);
            
            authService.disableMFA(userId, request.getPassword());
            
            logger.info("MFA disabled successfully for user: {}", userId);
            return ResponseEntity.ok(Map.of(
                "message", "MFA disabled successfully",
                "timestamp", System.currentTimeMillis()
            ));
            
        } catch (Exception e) {
            logger.error("MFA disable failed: {}", e.getMessage());
            return ResponseEntity.badRequest().body(Map.of(
                "error", "MFA disable failed",
                "message", e.getMessage(),
                "timestamp", System.currentTimeMillis()
            ));
        }
    }

    @GetMapping("/me")
    @Timed(value = "auth.me", description = "Time taken to get current user")
    public ResponseEntity<?> getCurrentUser(HttpServletRequest request) {
        try {
            String userId = authService.getUserIdFromToken(request);
            UserInfo userInfo = authService.getCurrentUser(userId);
            
            return ResponseEntity.ok(userInfo);
            
        } catch (Exception e) {
            logger.error("Get current user failed: {}", e.getMessage());
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of(
                "error", "Authentication required",
                "message", e.getMessage(),
                "timestamp", System.currentTimeMillis()
            ));
        }
    }

    @PostMapping("/change-password")
    @Timed(value = "auth.change_password", description = "Time taken to change password")
    public ResponseEntity<?> changePassword(@Valid @RequestBody ChangePasswordRequest request, HttpServletRequest httpRequest) {
        try {
            String userId = authService.getUserIdFromToken(httpRequest);
            
            logger.info("Password change request for user: {}", userId);
            
            authService.changePassword(userId, request.getCurrentPassword(), request.getNewPassword());
            
            logger.info("Password changed successfully for user: {}", userId);
            return ResponseEntity.ok(Map.of(
                "message", "Password changed successfully",
                "timestamp", System.currentTimeMillis()
            ));
            
        } catch (Exception e) {
            logger.error("Password change failed: {}", e.getMessage());
            return ResponseEntity.badRequest().body(Map.of(
                "error", "Password change failed",
                "message", e.getMessage(),
                "timestamp", System.currentTimeMillis()
            ));
        }
    }

    private ClientInfo getClientInfo(HttpServletRequest request) {
        return ClientInfo.builder()
                .ipAddress(getClientIpAddress(request))
                .userAgent(request.getHeader("User-Agent"))
                .build();
    }

    private String getClientIpAddress(HttpServletRequest request) {
        String[] ipHeaders = {
            "X-Forwarded-For",
            "Proxy-Client-IP",
            "WL-Proxy-Client-IP",
            "HTTP_CLIENT_IP",
            "HTTP_X_FORWARDED_FOR"
        };
        
        for (String header : ipHeaders) {
            String ip = request.getHeader(header);
            if (ip != null && !ip.isEmpty() && !"unknown".equalsIgnoreCase(ip)) {
                return ip.split(",")[0];
            }
        }
        
        return request.getRemoteAddr();
    }
}