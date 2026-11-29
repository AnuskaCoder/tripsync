package com.tripsync.common;

import java.time.OffsetDateTime;
import java.util.Map;

public class ErrorResponse {
    private OffsetDateTime timestamp;
    private int status;
    private String error;
    private String code;
    private String message;
    private Map<String, String> validationErrors;
    private String path;

    public ErrorResponse() {}

    public ErrorResponse(OffsetDateTime timestamp, int status, String error, String code,
                         String message, Map<String, String> validationErrors, String path) {
        this.timestamp = timestamp;
        this.status = status;
        this.error = error;
        this.code = code;
        this.message = message;
        this.validationErrors = validationErrors;
        this.path = path;
    }

    public static Builder builder() { return new Builder(); }

    public static class Builder {
        private final ErrorResponse value = new ErrorResponse();
        public Builder timestamp(OffsetDateTime v) { value.timestamp = v; return this; }
        public Builder status(int v) { value.status = v; return this; }
        public Builder error(String v) { value.error = v; return this; }
        public Builder code(String v) { value.code = v; return this; }
        public Builder message(String v) { value.message = v; return this; }
        public Builder validationErrors(Map<String, String> v) { value.validationErrors = v; return this; }
        public Builder path(String v) { value.path = v; return this; }
        public ErrorResponse build() { return value; }
    }

    public OffsetDateTime getTimestamp() { return timestamp; }
    public void setTimestamp(OffsetDateTime v) { timestamp = v; }
    public int getStatus() { return status; }
    public void setStatus(int v) { status = v; }
    public String getError() { return error; }
    public void setError(String v) { error = v; }
    public String getCode() { return code; }
    public void setCode(String v) { code = v; }
    public String getMessage() { return message; }
    public void setMessage(String v) { message = v; }
    public Map<String, String> getValidationErrors() { return validationErrors; }
    public void setValidationErrors(Map<String, String> v) { validationErrors = v; }
    public String getPath() { return path; }
    public void setPath(String v) { path = v; }
}
