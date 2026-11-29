package com.tripsync.common;

import org.springframework.http.HttpStatus;

public enum ErrorCode {
    // Auth errors
    INVALID_CREDENTIALS(HttpStatus.UNAUTHORIZED, "AUTH_001", "Invalid email or password"),
    TOKEN_EXPIRED(HttpStatus.UNAUTHORIZED, "AUTH_002", "Token has expired"),
    TOKEN_INVALID(HttpStatus.UNAUTHORIZED, "AUTH_003", "Invalid token"),
    TOKEN_REVOKED(HttpStatus.UNAUTHORIZED, "AUTH_004", "Token has been revoked"),
    REFRESH_TOKEN_REUSED(HttpStatus.UNAUTHORIZED, "AUTH_005", "Refresh token reuse detected"),
    ACCOUNT_LOCKED(HttpStatus.FORBIDDEN, "AUTH_006", "Account is locked"),
    EMAIL_ALREADY_EXISTS(HttpStatus.CONFLICT, "AUTH_007", "Email already registered"),
    EMAIL_NOT_VERIFIED(HttpStatus.FORBIDDEN, "AUTH_008", "Email not verified"),

    // User errors
    USER_NOT_FOUND(HttpStatus.NOT_FOUND, "USER_001", "User not found"),
    PROFILE_UPDATE_FAILED(HttpStatus.BAD_REQUEST, "USER_002", "Failed to update profile"),

    // Trip errors
    TRIP_NOT_FOUND(HttpStatus.NOT_FOUND, "TRIP_001", "Trip not found"),
    TRIP_ACCESS_DENIED(HttpStatus.FORBIDDEN, "TRIP_002", "Access denied to this trip"),
    TRIP_CREATOR_ONLY(HttpStatus.FORBIDDEN, "TRIP_003", "Only trip creator can perform this action"),
    TRIP_ORGANIZER_REQUIRED(HttpStatus.FORBIDDEN, "TRIP_004", "Organizer role required"),
    INVALID_TRIP_DATES(HttpStatus.BAD_REQUEST, "TRIP_005", "Invalid trip dates"),
    TRIP_STATUS_INVALID(HttpStatus.BAD_REQUEST, "TRIP_006", "Invalid trip status for this operation"),

    // Participant errors
    PARTICIPANT_NOT_FOUND(HttpStatus.NOT_FOUND, "PART_001", "Participant not found"),
    ALREADY_PARTICIPANT(HttpStatus.CONFLICT, "PART_002", "User is already a participant"),
    CANNOT_REMOVE_CREATOR(HttpStatus.FORBIDDEN, "PART_003", "Cannot remove trip creator"),
    INVITATION_NOT_FOUND(HttpStatus.NOT_FOUND, "PART_004", "Invitation not found"),
    INVITATION_EXPIRED(HttpStatus.GONE, "PART_005", "Invitation has expired"),
    INVITATION_ALREADY_USED(HttpStatus.CONFLICT, "PART_006", "Invitation already used"),

    // Family errors
    FAMILY_NOT_FOUND(HttpStatus.NOT_FOUND, "FAM_001", "Family not found"),
    FAMILY_REP_REQUIRED(HttpStatus.FORBIDDEN, "FAM_002", "Family representative required"),
    MEMBER_ALREADY_EXISTS(HttpStatus.CONFLICT, "FAM_003", "User is already a member"),
    CANNOT_REMOVE_REPRESENTATIVE(HttpStatus.FORBIDDEN, "FAM_004", "Cannot remove family representative"),

    // Expense errors
    EXPENSE_NOT_FOUND(HttpStatus.NOT_FOUND, "EXP_001", "Expense not found"),
    EXPENSE_AMOUNT_INVALID(HttpStatus.BAD_REQUEST, "EXP_002", "Invalid expense amount"),
    SPLIT_VALIDATION_FAILED(HttpStatus.BAD_REQUEST, "EXP_003", "Split amounts do not match expense total"),
    SPLIT_BENEFICIARY_INVALID(HttpStatus.BAD_REQUEST, "EXP_004", "Invalid split beneficiary"),
    PAYER_NOT_BENEFICIARY(HttpStatus.BAD_REQUEST, "EXP_005", "Payer must be a beneficiary unless explicitly excluded"),

    // Settlement errors
    SETTLEMENT_NOT_FOUND(HttpStatus.NOT_FOUND, "SET_001", "Settlement not found"),
    INVALID_SETTLEMENT_AMOUNT(HttpStatus.BAD_REQUEST, "SET_002", "Invalid settlement amount"),
    ALREADY_SETTLED(HttpStatus.CONFLICT, "SET_003", "Already settled"),

    // Payment errors
    PAYMENT_NOT_FOUND(HttpStatus.NOT_FOUND, "PAY_001", "Payment not found"),
    PAYMENT_VERIFICATION_FAILED(HttpStatus.BAD_REQUEST, "PAY_002", "Payment verification failed"),
    UPI_ID_INVALID(HttpStatus.BAD_REQUEST, "PAY_003", "Invalid UPI ID"),
    IDEMPOTENCY_KEY_EXISTS(HttpStatus.CONFLICT, "PAY_004", "Idempotency key already processed"),

    // Media errors
    MEDIA_NOT_FOUND(HttpStatus.NOT_FOUND, "MED_001", "Media not found"),
    FILE_TYPE_NOT_ALLOWED(HttpStatus.BAD_REQUEST, "MED_002", "File type not allowed"),
    FILE_TOO_LARGE(HttpStatus.BAD_REQUEST, "MED_003", "File size exceeds limit"),
    UPLOAD_FAILED(HttpStatus.INTERNAL_SERVER_ERROR, "MED_004", "File upload failed"),

    // AI errors
    AI_SERVICE_UNAVAILABLE(HttpStatus.SERVICE_UNAVAILABLE, "AI_001", "AI service unavailable"),
    AI_GENERATION_FAILED(HttpStatus.INTERNAL_SERVER_ERROR, "AI_002", "AI generation failed"),
    AI_INVALID_RESPONSE(HttpStatus.INTERNAL_SERVER_ERROR, "AI_003", "AI returned invalid response"),

    // Validation errors
    VALIDATION_FAILED(HttpStatus.BAD_REQUEST, "VAL_001", "Validation failed"),
    INVALID_INPUT(HttpStatus.BAD_REQUEST, "VAL_002", "Invalid input"),

    // Generic errors
    INTERNAL_ERROR(HttpStatus.INTERNAL_SERVER_ERROR, "GEN_001", "Internal server error"),
    RESOURCE_NOT_FOUND(HttpStatus.NOT_FOUND, "GEN_002", "Resource not found"),
    ACCESS_DENIED(HttpStatus.FORBIDDEN, "GEN_003", "Access denied");

    private final HttpStatus httpStatus;
    private final String code;
    private final String defaultMessage;

    ErrorCode(HttpStatus httpStatus, String code, String defaultMessage) {
        this.httpStatus = httpStatus;
        this.code = code;
        this.defaultMessage = defaultMessage;
    }

    public HttpStatus getHttpStatus() {
        return httpStatus;
    }

    public String getCode() {
        return code;
    }

    public String getDefaultMessage() {
        return defaultMessage;
    }
}
