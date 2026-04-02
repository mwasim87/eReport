package com.ereport.admin.dto;

import lombok.*;
import java.time.LocalDateTime;

@Data @Builder
public class ApiResponse<T> {

    private boolean       success;
    private String        message;
    private T             data;
    private int           statusCode;
    private LocalDateTime timestamp;

    public static <T> ApiResponse<T> ok(T data, String message) {
        return ApiResponse.<T>builder()
            .success(true).message(message).data(data)
            .statusCode(200).timestamp(LocalDateTime.now()).build();
    }

    public static <T> ApiResponse<T> created(T data, String message) {
        return ApiResponse.<T>builder()
            .success(true).message(message).data(data)
            .statusCode(201).timestamp(LocalDateTime.now()).build();
    }

    public static <T> ApiResponse<T> error(String message, int code) {
        return ApiResponse.<T>builder()
            .success(false).message(message)
            .statusCode(code).timestamp(LocalDateTime.now()).build();
    }

    public static <T> ApiResponse<T> noContent(String message) {
        return ApiResponse.<T>builder()
            .success(true).message(message)
            .statusCode(204).timestamp(LocalDateTime.now()).build();
    }
}