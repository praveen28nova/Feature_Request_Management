package com.example.featurerequest.controller;

import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class HealthController {

    @GetMapping(value = "/", produces = MediaType.TEXT_HTML_VALUE)
    public String home() {
        return """
                <!DOCTYPE html>
                <html>
                <head>
                    <title>Feature Request Management API</title>
                    <style>
                        body {
                            font-family: Arial, sans-serif;
                            background: #f1f5f9;
                            margin: 0;
                            padding: 35px;
                            color: #1e293b;
                        }
                        .container {
                            max-width: 1000px;
                            margin: auto;
                            background: white;
                            padding: 30px;
                            border-radius: 12px;
                        }
                        h1 { color: #1d4ed8; }
                        h2 {
                            margin-top: 30px;
                            border-bottom: 2px solid #e2e8f0;
                            padding-bottom: 10px;
                        }
                        table {
                            width: 100%;
                            border-collapse: collapse;
                            margin-top: 15px;
                        }
                        th, td {
                            padding: 12px;
                            text-align: left;
                            border-bottom: 1px solid #e2e8f0;
                        }
                        th { background: #eff6ff; }
                        .method { font-weight: bold; color: #15803d; }
                        .status { color: #15803d; font-weight: bold; }
                        a { color: #2563eb; text-decoration: none; }
                        footer { margin-top: 30px; color: #64748b; }
                    </style>
                </head>
                <body>
                    <div class="container">
                        <h1>Feature Request Management System</h1>
                        <p>Backend REST API Documentation</p>
                        <p class="status">&#9679; Backend Server is Running Successfully</p>

                        <h2>Technology Stack</h2>
                        <p>Java 21 | Spring Boot 3.5.7 | MongoDB Atlas | Spring Security | JWT</p>

                        <h2>Authentication APIs</h2>
                        <table>
                            <tr><th>Method</th><th>Endpoint</th></tr>
                            <tr><td>POST</td><td>/api/auth/register</td></tr>
                            <tr><td>POST</td><td>/api/auth/login</td></tr>
                            <tr><td>GET</td><td>/api/auth/me</td></tr>
                        </table>

                        <h2>Feature Request APIs</h2>
                        <table>
                            <tr><th>Method</th><th>Endpoint</th></tr>
                            <tr><td>POST</td><td>/api/feature-requests</td></tr>
                            <tr><td>GET</td><td>/api/feature-requests</td></tr>
                            <tr><td>GET</td><td>/api/feature-requests/public</td></tr>
                            <tr><td>GET</td><td>/api/feature-requests/{id}</td></tr>
                            <tr><td>PUT</td><td>/api/feature-requests/{id}</td></tr>
                            <tr><td>PATCH</td><td>/api/feature-requests/{id}/status</td></tr>
                            <tr><td>PATCH</td><td>/api/feature-requests/{id}/visibility</td></tr>
                            <tr><td>PATCH</td><td>/api/feature-requests/{id}/manage</td></tr>
                            <tr><td>DELETE</td><td>/api/feature-requests/{id}</td></tr>
                        </table>

                        <h2>User Management APIs</h2>
                        <table>
                            <tr><th>Method</th><th>Endpoint</th></tr>
                            <tr><td>GET</td><td>/api/users</td></tr>
                            <tr><td>GET</td><td>/api/users/{id}</td></tr>
                            <tr><td>PATCH</td><td>/api/users/{id}/active</td></tr>
                        </table>

                        <h2>API Testing &amp; Documentation</h2>
                        <p>
                            <a href="/swagger-ui/index.html">Open Swagger UI - Explore and Test APIs</a>
                        </p>

                        <footer>
                            Feature Request Management System | Spring Boot Backend
                        </footer>
                    </div>
                </body>
                </html>
                """;
    }
}
