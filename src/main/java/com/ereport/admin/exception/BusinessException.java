package com.ereport.admin.exception;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.ResponseStatus;

/**
 * Thrown when a business rule is violated, e.g.:
 *  - Duplicate application code / username / email
 *  - Role name already exists in same application
 *  - Deleting a role that still has users assigned
 *  - Assigning a role that belongs to a different application
 * Maps to HTTP 400 Bad Request.
 */
@ResponseStatus(HttpStatus.BAD_REQUEST)
public class BusinessException extends RuntimeException {

    public BusinessException(String message) {
        super(message);
    }
}
