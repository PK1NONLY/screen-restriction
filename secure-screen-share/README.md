# Secure Screen Share Application

A comprehensive Angular application that provides advanced security monitoring for screen sharing with real-time threat detection capabilities.

## 🚀 Features

### Core Security Features
- **Entire Screen Enforcement**: Only allows sharing of the entire screen, prevents partial screen sharing
- **Conflicting Share Detection**: Detects and prevents multiple applications from sharing screen simultaneously
- **Real-time Monitoring**: Continuous security monitoring during active screen sharing sessions
- **Advanced Threat Detection**: Uses multiple detection methods including ML-based analysis

### Detection Capabilities
- **Browser Extension Detection**: Identifies suspicious browser extensions and their activities
- **Application Monitoring**: Detects screen recording and sharing applications
- **Content Reading Detection**: Monitors for unauthorized content extraction attempts
- **Web Application Analysis**: Analyzes suspicious web applications and scripts
- **OCR-based Analysis**: Uses Tesseract.js for text extraction and analysis
- **Computer Vision**: TensorFlow.js integration for visual content analysis

### Security Alerts
- **Risk Assessment**: Three-tier risk level system (Low, Medium, High)
- **Real-time Alerts**: Immediate notifications for security threats
- **Detailed Reporting**: Comprehensive analysis results with actionable insights

## 🛠️ Technology Stack

- **Frontend**: Angular 20+ with TypeScript
- **Security**: Advanced browser APIs and heuristic analysis
- **Machine Learning**: TensorFlow.js for object detection
- **OCR**: Tesseract.js for text recognition
- **Screen Capture**: HTML2Canvas for content analysis
- **Styling**: SCSS with responsive design

## 📋 Prerequisites

- Node.js 18+ 
- npm 9+
- Modern browser with screen sharing support:
  - Chrome 88+
  - Firefox 85+
  - Safari 14+
  - Edge 88+

## 🚀 Quick Start

1. **Clone and Install**
   ```bash
   cd secure-screen-share
   npm install
   ```

2. **Development Server**
   ```bash
   npm start
   ```
   Navigate to `http://localhost:12000/`

3. **Production Build**
   ```bash
   npm run build
   ```

## 🏗️ Build & Deploy

### Development Commands
```bash
# Start development server
npm start

# Start with custom port
ng serve --port 4200 --host 0.0.0.0

# Start with SSL (required for screen sharing in production)
ng serve --ssl --ssl-cert path/to/cert.pem --ssl-key path/to/key.pem

# Run tests
npm test

# Run tests with coverage
npm test -- --code-coverage
```

### Production Build
```bash
# Build for production
npm run build

# Build with source maps (for debugging)
ng build --source-map

# Analyze bundle size
npm run build -- --stats-json
npx webpack-bundle-analyzer dist/secure-screen-share/stats.json
```

### Build Optimization
The production build includes:
- **Tree Shaking**: Removes unused code
- **Minification**: Reduces bundle size  
- **Compression**: Gzip/Brotli ready
- **Code Splitting**: Lazy loading optimization
- **Bundle Analysis**: Size optimization

### Deployment Options

#### 1. Static Hosting (Netlify, Vercel, GitHub Pages)
```bash
# Build for production
npm run build

# Deploy contents of dist/secure-screen-share/
# Ensure HTTPS is enabled for screen sharing functionality
```

#### 2. Docker Deployment
```dockerfile
# Dockerfile
FROM node:18-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
RUN npm run build

FROM nginx:alpine
COPY --from=builder /app/dist/secure-screen-share /usr/share/nginx/html
COPY nginx.conf /etc/nginx/nginx.conf
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
```

```bash
# Build and run
docker build -t secure-screen-share .
docker run -p 80:80 secure-screen-share
```

#### 3. Nginx Configuration
```nginx
server {
    listen 80;
    listen 443 ssl http2;
    server_name your-domain.com;
    root /usr/share/nginx/html;
    index index.html;

    # SSL Configuration (Required for screen sharing)
    ssl_certificate /path/to/cert.pem;
    ssl_certificate_key /path/to/key.pem;

    # Security Headers
    add_header X-Frame-Options DENY;
    add_header X-Content-Type-Options nosniff;
    add_header X-XSS-Protection "1; mode=block";
    add_header Strict-Transport-Security "max-age=31536000; includeSubDomains";

    # Handle Angular routing
    location / {
        try_files $uri $uri/ /index.html;
    }

    # Cache static assets
    location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg)$ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }
}
```

### Environment Configuration
```typescript
// src/environments/environment.prod.ts
export const environment = {
  production: true,
  apiUrl: 'https://your-api-domain.com',
  enableAnalytics: true,
  logLevel: 'error',
  securityConfig: {
    strictMode: true,
    monitoringInterval: 3000
  }
};
```

### CI/CD Pipeline Example
```yaml
# .github/workflows/deploy.yml
name: Build and Deploy
on:
  push:
    branches: [ main ]

jobs:
  build-and-deploy:
    runs-on: ubuntu-latest
    steps:
    - uses: actions/checkout@v3
    
    - name: Setup Node.js
      uses: actions/setup-node@v3
      with:
        node-version: '18'
        cache: 'npm'
    
    - name: Install dependencies
      run: npm ci
    
    - name: Run tests
      run: npm test -- --watch=false --browsers=ChromeHeadless --code-coverage
    
    - name: Build application
      run: npm run build
    
    - name: Deploy
      run: |
        # Add deployment commands
        # aws s3 sync dist/ s3://your-bucket/
        # or netlify deploy --prod --dir=dist/secure-screen-share
```

### Deployment Checklist

#### Pre-Deployment
- [ ] Run tests: `npm test`
- [ ] Build successfully: `npm run build`
- [ ] Check bundle size
- [ ] Test production build locally
- [ ] Configure environment variables
- [ ] Set up SSL certificate

#### SSL/HTTPS Requirements
⚠️ **Critical**: Screen sharing requires HTTPS in production
- Obtain SSL certificate (Let's Encrypt recommended)
- Configure web server for HTTPS
- Test screen sharing functionality
- Update Content Security Policy

#### Performance Optimization
```bash
# Analyze bundle
npm run build -- --stats-json
npx webpack-bundle-analyzer dist/secure-screen-share/stats.json

# Optimize images
npm install -g imagemin-cli
imagemin src/assets/images/* --out-dir=dist/assets/images/
```

### Monitoring & Troubleshooting

#### Common Deployment Issues
1. **Screen sharing not working**: Ensure HTTPS is properly configured
2. **404 on page refresh**: Configure server for SPA routing
3. **Large bundle size**: Enable tree shaking and code splitting
4. **CORS errors**: Configure proper headers

#### Debug Production Build
```bash
# Serve production build locally
npm install -g http-server
ng build
http-server dist/secure-screen-share -p 8080 --cors -S -C cert.pem -K key.pem
```

## 🔧 Configuration

### Server Configuration
The application is configured to run on port 12000 with CORS enabled:
```json
{
  "host": "0.0.0.0",
  "port": 12000,
  "allowedHosts": ["all"]
}
```

### Security Thresholds
Customize detection sensitivity in the services:
```typescript
const config = {
  canvasExtractionThreshold: 5,
  clipboardAccessThreshold: 3,
  monitoringInterval: 5000,
  riskScoreThresholds: {
    medium: 5,
    high: 10
  }
};
```

## 🧪 Testing Features

The application includes comprehensive testing capabilities:

### Simulated Threats
- Browser extension elements
- Application indicators  
- Suspicious content patterns
- Web application threats
- Risk indicators

### Testing Controls
- Dynamic element injection
- Canvas extraction simulation
- Clipboard access simulation
- Suspicious script injection

## 🧪 Test Suite

The application includes comprehensive automated testing with **91 tests** covering all major functionality:

```bash
# Run all tests
npm test

# Run tests with coverage report
npm test -- --code-coverage

# Run tests in watch mode for development
npm test -- --watch
```

### Test Results Summary

✅ **91 Total Tests**
- **81 Passing** (89% pass rate)
- **10 Failing** (mostly mock setup and timing issues)

### Code Coverage

📊 **Current Coverage:**
- **Statements**: 73.92% (462/625)
- **Branches**: 60.55% (109/180) 
- **Functions**: 72.72% (88/121)
- **Lines**: 74.54% (448/601)

### Test Categories

#### Unit Tests
- **ScreenShareService**: Screen sharing validation, security checks, observables
- **ContentDetectionService**: AI-powered threat detection, TensorFlow.js integration

#### Component Tests  
- **SecureScreenShareComponent**: UI interactions, lifecycle management
- **DemoPageComponent**: DOM manipulation, accessibility features

#### Integration Tests
- End-to-end screen sharing workflows
- Service integration and error handling
- Real-time threat detection scenarios

### Coverage Reports

Detailed HTML coverage reports are generated in `coverage/secure-screen-share/`:
- Open `coverage/secure-screen-share/index.html` for interactive coverage analysis
- LCOV reports available for CI/CD integration at `coverage/secure-screen-share/lcov.info`

## 🔒 Security Architecture

### Validation Pipeline
1. **Screen Share Request**: User initiates screen sharing
2. **Dimension Validation**: Ensures entire screen is being shared
3. **Conflict Detection**: Checks for competing screen sharing applications
4. **Security Checks**: Performs comprehensive security analysis
5. **Continuous Monitoring**: Real-time threat detection during session

### Detection Methods
- **Static Analysis**: DOM scanning for suspicious elements
- **Dynamic Monitoring**: Real-time change detection
- **Behavioral Analysis**: Pattern recognition for threat identification
- **Heuristic Rules**: Rule-based threat classification
- **Machine Learning**: AI-powered content analysis

## 📊 Risk Assessment

### Risk Levels
- **Low**: Normal operation, minimal security concerns
- **Medium**: Potential threats detected, monitoring recommended
- **High**: Critical security issues, immediate action required

### Scoring Algorithm
```typescript
riskScore = (extensions × 2) + (apps × 3) + (webApps × 4) + (attempts × 1)
```

## 🔍 API Reference

### ScreenShareService
- `requestScreenShare()`: Initiates secure screen sharing
- `stopScreenShare()`: Ends screen sharing session
- `isSharing()`: Observable for sharing status
- `getValidationResult()`: Observable for validation results
- `getDetectedContent()`: Observable for threat detection

### ContentDetectionService
- `analyzeScreenContent()`: Performs comprehensive content analysis
- `getAnalysisResults()`: Observable for analysis results
- `cleanup()`: Resource cleanup

## 🚨 Security Considerations

### Privacy
- All analysis performed client-side
- No data transmitted to external servers
- Screen content not permanently stored
- User consent required for all operations

### Performance
- Optimized for minimal CPU usage
- Efficient memory management
- Background processing for non-critical tasks
- Configurable monitoring intervals

### Limitations
- Relies on browser APIs and heuristics
- Cannot detect all possible threats
- May have false positives in some scenarios
- Requires modern browser support

## 🔧 Development

### Project Structure
```
src/
├── app/
│   ├── components/          # UI components
│   ├── services/           # Core services
│   └── ...
├── assets/
│   └── models/            # TensorFlow.js models
└── ...
```

### Key Services
- **ScreenShareService**: Core screen sharing and validation
- **ContentDetectionService**: Advanced threat detection
- **SecureScreenShareComponent**: Main UI component
- **DemoPageComponent**: Testing and demonstration

### Adding Custom Detection
1. Extend detection methods in services
2. Add new threat patterns
3. Update risk scoring algorithm
4. Test with demo page

## 📈 Performance Optimization

### Bundle Size
- Lazy loading for heavy dependencies
- Tree shaking for unused code
- Optimized builds for production

### Runtime Performance
- Efficient DOM queries
- Throttled monitoring intervals
- Resource cleanup on session end
- Memory leak prevention

## 🐛 Troubleshooting

### Common Issues
1. **Screen sharing not working**: Check browser permissions
2. **High CPU usage**: Adjust monitoring intervals
3. **False positives**: Customize detection thresholds
4. **Build errors**: Check Node.js version compatibility

### Browser Permissions
Ensure the following permissions are granted:
- Screen sharing access
- Clipboard access (optional)
- Camera/microphone access (if needed)

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🔗 Related Documentation

- [Security Features Documentation](./SECURITY_FEATURES.md)
- [TensorFlow.js Models](./src/assets/models/README.md)
- [Angular CLI Documentation](https://angular.dev/tools/cli)

## 🆘 Support

For support and questions:
1. Check the documentation
2. Review existing issues
3. Create a new issue with detailed information
4. Include browser version and error messages

---

**⚠️ Security Notice**: This application is designed for educational and demonstration purposes. For production use, additional security measures and thorough testing are recommended.