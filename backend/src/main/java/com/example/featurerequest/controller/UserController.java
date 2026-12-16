package com.example.featurerequest.controller;

import com.example.featurerequest.common.ApiResponse;
import com.example.featurerequest.dto.UpdateUserActiveDto;
import com.example.featurerequest.dto.UserResponseDto;
import com.example.featurerequest.service.UserService;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/users")
@PreAuthorize("hasRole('ADMIN')")
public class UserController {

    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    @GetMapping
    public ApiResponse<List<UserResponseDto>> findAll() {
        return ApiResponse.success("Users fetched", userService.findAll());
    }

    @GetMapping("/{id}")
    public ApiResponse<UserResponseDto> findById(@PathVariable String id) {
        return ApiResponse.success("User fetched", userService.findById(id));
    }

    @PatchMapping("/{id}/active")
    public ApiResponse<UserResponseDto> setActive(
            @PathVariable String id,
            @Valid @RequestBody UpdateUserActiveDto dto) {
        return ApiResponse.success("User active state updated", userService.setActive(id, dto.active()));
    }
}
