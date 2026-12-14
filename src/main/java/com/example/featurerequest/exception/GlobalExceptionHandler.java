package com.example.featurerequest.exception;

import com.example.featurerequest.common.ApiErrorResponse;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.AuthenticationException;
import org.springframework.web.HttpRequestMethodNotSupportedException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;

@RestControllerAdvice
public class GlobalExceptionHandler {

    @ExceptionHandler(ResourceNotFoundException.class)
    public ResponseEntity<ApiErrorResponse> notFound(ResourceNotFoundException ex, HttpServletRequest request) {
        return response(ex.getMessage(), HttpStatus.NOT_FOUND, request, Map.of());
    }

    @ExceptionHandler({DuplicateEmailException.class, DuplicateTitleException.class})
    public ResponseEntity<ApiErrorResponse> conflict(RuntimeException ex, HttpServletRequest request) {
        return response(ex.getMessage(), HttpStatus.CONFLICT, request, Map.of());
    }

    @ExceptionHandler(DuplicateKeyException.class)
    public ResponseEntity<ApiErrorResponse> duplicateKey(DuplicateKeyException ex, HttpServletRequest request) {
        String message = "Duplicate value violates unique constraint";
        if (ex.getMessage() != null && ex.getMessage().contains("normalizedTitle")) {
            message = "A feature request with this title already exists";
        } else if (ex.getMessage() != null && ex.getMessage().contains("email")) {
            message = "Email is already registered";
        }
        return response(message, HttpStatus.CONFLICT, request, Map.of());
    }

    @ExceptionHandler(BadRequestException.class)
    public ResponseEntity<ApiErrorResponse> badRequest(BadRequestException ex, HttpServletRequest request) {
        return response(ex.getMessage(), HttpStatus.BAD_REQUEST, request, Map.of());
    }

    @ExceptionHandler(UnauthorizedException.class)
    public ResponseEntity<ApiErrorResponse> unauthorized(UnauthorizedException ex, HttpServletRequest request) {
        return response(ex.getMessage(), HttpStatus.UNAUTHORIZED, request, Map.of());
    }

    @ExceptionHandler(AuthenticationException.class)
    public ResponseEntity<ApiErrorResponse> authenticationFailed(AuthenticationException ex, HttpServletRequest request) {
        return response("Authentication required or invalid credentials", HttpStatus.UNAUTHORIZED, request, Map.of());
    }

    @ExceptionHandler({ForbiddenException.class, AccessDeniedException.class})
    public ResponseEntity<ApiErrorResponse> forbidden(RuntimeException ex, HttpServletRequest request) {
        return response(ex.getMessage() != null ? ex.getMessage() : "Access denied", HttpStatus.FORBIDDEN, request, Map.of());
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ApiErrorResponse> validation(MethodArgumentNotValidException ex, HttpServletRequest request) {
        Map<String, String> errors = new LinkedHashMap<>();
        ex.getBindingResult().getFieldErrors().forEach(error ->
                errors.put(error.getField(), error.getDefaultMessage()));
        return response("Validation failed", HttpStatus.BAD_REQUEST, request, errors);
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<ApiErrorResponse> unreadable(HttpMessageNotReadableException ex, HttpServletRequest request) {
        return response("Malformed JSON request or invalid field value", HttpStatus.BAD_REQUEST, request, Map.of());
    }

    @ExceptionHandler(HttpRequestMethodNotSupportedException.class)
    public ResponseEntity<ApiErrorResponse> methodNotSupported(
            HttpRequestMethodNotSupportedException ex, HttpServletRequest request) {
        return response("HTTP method not allowed", HttpStatus.METHOD_NOT_ALLOWED, request, Map.of());
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ApiErrorResponse> unexpected(Exception ex, HttpServletRequest request) {
        return response("An unexpected error occurred", HttpStatus.INTERNAL_SERVER_ERROR, request, Map.of());
    }

    private ResponseEntity<ApiErrorResponse> response(
            String message, HttpStatus status, HttpServletRequest request, Map<String, String> fieldErrors) {
        ApiErrorResponse body = new ApiErrorResponse(
                false, message, status.value(), request.getRequestURI(), Instant.now(), fieldErrors);
        return ResponseEntity.status(status).body(body);
    }
}
