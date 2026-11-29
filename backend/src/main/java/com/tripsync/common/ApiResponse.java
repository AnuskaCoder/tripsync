package com.tripsync.common;


import java.time.OffsetDateTime;

public class ApiResponse<T> {
    private boolean success;
    private T data;
    private String message;
    private OffsetDateTime timestamp;

    public ApiResponse() { }
    public ApiResponse(boolean success, T data, String message, OffsetDateTime timestamp) {
        this.success = success; this.data = data; this.message = message; this.timestamp = timestamp;
    }

    public static <T> Builder<T> builder() {
        return new Builder<>();
    }

    public boolean isSuccess() { return success; }
    public void setSuccess(boolean success) { this.success = success; }
    public T getData() { return data; }
    public void setData(T data) { this.data = data; }
    public String getMessage() { return message; }
    public void setMessage(String message) { this.message = message; }
    public OffsetDateTime getTimestamp() { return timestamp; }
    public void setTimestamp(OffsetDateTime timestamp) { this.timestamp = timestamp; }

    public static final class Builder<T> {
        private boolean success;
        private T data;
        private String message;
        private OffsetDateTime timestamp;
        public Builder<T> success(boolean success) { this.success = success; return this; }
        public Builder<T> data(T data) { this.data = data; return this; }
        public Builder<T> message(String message) { this.message = message; return this; }
        public Builder<T> timestamp(OffsetDateTime timestamp) { this.timestamp = timestamp; return this; }
        public ApiResponse<T> build() {
            return new ApiResponse<>(success, data, message, timestamp);
        }
    }

    public static <T> ApiResponse<T> success(T data) {
        return ApiResponse.<T>builder()
                .success(true)
                .data(data)
                .timestamp(OffsetDateTime.now())
                .build();
    }

    public static <T> ApiResponse<T> success(T data, String message) {
        return ApiResponse.<T>builder()
                .success(true)
                .data(data)
                .message(message)
                .timestamp(OffsetDateTime.now())
                .build();
    }

    public static <T> ApiResponse<T> error(String message) {
        return ApiResponse.<T>builder()
                .success(false)
                .message(message)
                .timestamp(OffsetDateTime.now())
                .build();
    }
}
