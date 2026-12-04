package com.tripsync.common;

import lombok.Getter;
import org.springframework.http.HttpStatus;

@Getter
public class TripSyncException extends RuntimeException {
    private final ErrorCode errorCode;
    private final String customMessage;

    public TripSyncException(ErrorCode errorCode) {
        super(errorCode.getDefaultMessage());
        this.errorCode = errorCode;
        this.customMessage = null;
    }

    public TripSyncException(ErrorCode errorCode, String customMessage) {
        super(customMessage);
        this.errorCode = errorCode;
        this.customMessage = customMessage;
    }

    public TripSyncException(ErrorCode errorCode, String customMessage, Throwable cause) {
        super(customMessage, cause);
        this.errorCode = errorCode;
        this.customMessage = customMessage;
    }

    public String getMessage() {
        return customMessage != null ? customMessage : errorCode.getDefaultMessage();
    }

    public HttpStatus getHttpStatus() {
        return errorCode.getHttpStatus();
    }

    public ErrorCode getErrorCode() {
        return errorCode;
    }
}
