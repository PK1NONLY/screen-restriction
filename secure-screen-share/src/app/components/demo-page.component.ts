import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-demo-page',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="demo-page">
      <div class="header">
        <h1>Security Testing Demo</h1>
        <p>This page contains various elements to test the security detection features</p>
      </div>

      <div class="test-sections">
        <!-- Extension simulation -->
        <div class="test-section">
          <h2>🧩 Browser Extension Simulation</h2>
          <div class="test-items">
            <div class="extension-popup" data-extension-id="test-extension">
              <span class="extension-icon">🛡️</span>
              <span>AdBlock Plus</span>
            </div>
            <div class="chrome-extension-toolbar">
              <span>Chrome Extension Toolbar</span>
            </div>
            <iframe src="about:blank" class="extension-frame" data-extension="password-manager"></iframe>
          </div>
        </div>

        <!-- App simulation -->
        <div class="test-section">
          <h2>💻 Application Simulation</h2>
          <div class="test-items">
            <div class="app-indicator">OBS Studio - Screen Recording</div>
            <div class="app-indicator">Zoom - Screen Sharing Active</div>
            <div class="app-indicator">Discord - Screen Share</div>
          </div>
        </div>

        <!-- Suspicious content -->
        <div class="test-section">
          <h2>⚠️ Suspicious Content</h2>
          <div class="test-items">
            <div data-extract="true">Content Extractor Tool</div>
            <div data-scrape="content">Web Scraper Active</div>
            <div data-capture="screen">Screen Capture Utility</div>
            <canvas id="hidden-canvas" style="display: none;" width="1" height="1"></canvas>
          </div>
        </div>

        <!-- Web app simulation -->
        <div class="test-section">
          <h2>🌐 Web Application Simulation</h2>
          <div class="test-items">
            <iframe src="about:blank" title="Screen Recorder Web App"></iframe>
            <div class="webapp-indicator">
              <span>Automation Tool Dashboard</span>
              <button (click)="simulateContentReading()">Extract Page Content</button>
            </div>
          </div>
        </div>

        <!-- Risk indicators -->
        <div class="test-section">
          <h2>🚨 Risk Indicators</h2>
          <div class="test-items">
            <div class="risk-text">Inject Script into DOM</div>
            <div class="risk-text">Bypass Security Measures</div>
            <div class="risk-text">Unauthorized Access Detected</div>
            <div class="risk-text">Malicious Code Execution</div>
          </div>
        </div>

        <!-- Testing controls -->
        <div class="test-section">
          <h2>🧪 Testing Controls</h2>
          <div class="test-controls">
            <button (click)="addExtensionElement()" class="test-button">
              Add Extension Element
            </button>
            <button (click)="simulateCanvasExtraction()" class="test-button">
              Simulate Canvas Extraction
            </button>
            <button (click)="simulateClipboardAccess()" class="test-button">
              Simulate Clipboard Access
            </button>
            <button (click)="addSuspiciousScript()" class="test-button">
              Add Suspicious Script
            </button>
            <button (click)="clearTestElements()" class="test-button danger">
              Clear Test Elements
            </button>
          </div>
        </div>
      </div>

      <div class="instructions">
        <h3>📋 Testing Instructions</h3>
        <ol>
          <li>Start the secure screen share above</li>
          <li>Use the testing controls to simulate various security threats</li>
          <li>Observe how the security system detects and reports these threats</li>
          <li>Try opening browser extensions or other applications while sharing</li>
          <li>Monitor the real-time security alerts and content analysis</li>
        </ol>
      </div>
    </div>
  `,
  styles: [`
    .demo-page {
      max-width: 1000px;
      margin: 0 auto;
      padding: 20px;
    }

    .header {
      text-align: center;
      margin-bottom: 30px;
      padding: 20px;
      background: white;
      border-radius: 12px;
      box-shadow: 0 2px 4px rgba(0,0,0,0.1);
    }

    .test-sections {
      display: grid;
      gap: 20px;
    }

    .test-section {
      background: white;
      border-radius: 12px;
      padding: 20px;
      box-shadow: 0 2px 4px rgba(0,0,0,0.1);
    }

    .test-section h2 {
      margin-bottom: 16px;
      color: #2c3e50;
      border-bottom: 2px solid #ecf0f1;
      padding-bottom: 8px;
    }

    .test-items {
      display: grid;
      gap: 12px;
    }

    .extension-popup {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 8px 12px;
      background: #f8f9fa;
      border: 1px solid #dee2e6;
      border-radius: 6px;
      font-size: 14px;
    }

    .chrome-extension-toolbar {
      padding: 8px 12px;
      background: #e3f2fd;
      border: 1px solid #2196f3;
      border-radius: 6px;
      font-size: 14px;
    }

    .extension-frame {
      width: 100%;
      height: 60px;
      border: 1px solid #ccc;
      border-radius: 4px;
    }

    .app-indicator {
      padding: 8px 12px;
      background: #fff3e0;
      border: 1px solid #ff9800;
      border-radius: 6px;
      font-size: 14px;
    }

    .webapp-indicator {
      padding: 12px;
      background: #fce4ec;
      border: 1px solid #e91e63;
      border-radius: 6px;
      display: flex;
      justify-content: space-between;
      align-items: center;
    }

    .risk-text {
      padding: 8px 12px;
      background: #ffebee;
      border: 1px solid #f44336;
      border-radius: 6px;
      color: #d32f2f;
      font-weight: 500;
    }

    .test-controls {
      display: flex;
      flex-wrap: wrap;
      gap: 12px;
    }

    .test-button {
      padding: 10px 16px;
      background: #2196f3;
      color: white;
      border: none;
      border-radius: 6px;
      cursor: pointer;
      font-size: 14px;
      transition: background-color 0.3s;
    }

    .test-button:hover {
      background: #1976d2;
    }

    .test-button.danger {
      background: #f44336;
    }

    .test-button.danger:hover {
      background: #d32f2f;
    }

    .instructions {
      margin-top: 30px;
      padding: 20px;
      background: #e8f5e8;
      border: 1px solid #4caf50;
      border-radius: 12px;
    }

    .instructions h3 {
      color: #2e7d32;
      margin-bottom: 16px;
    }

    .instructions ol {
      color: #2e7d32;
      line-height: 1.6;
    }

    .instructions li {
      margin-bottom: 8px;
    }

    iframe {
      width: 100%;
      height: 100px;
      border: 1px solid #ddd;
      border-radius: 4px;
    }
  `]
})
export class DemoPageComponent {
  private testElementsContainer: HTMLElement | null = null;

  constructor() {
    // Create a container for dynamically added test elements
    this.testElementsContainer = document.createElement('div');
    this.testElementsContainer.id = 'dynamic-test-elements';
    this.testElementsContainer.style.display = 'none';
    document.body.appendChild(this.testElementsContainer);
  }

  addExtensionElement(): void {
    const element = document.createElement('div');
    element.className = 'dynamic-extension-element';
    element.setAttribute('data-extension-id', 'dynamic-test-extension');
    element.innerHTML = '<span>🔧 Dynamic Extension Element</span>';
    element.style.cssText = 'position: fixed; top: 10px; right: 10px; background: yellow; padding: 8px; border-radius: 4px; z-index: 9999;';
    
    document.body.appendChild(element);
    
    // Remove after 5 seconds
    setTimeout(() => {
      if (element.parentNode) {
        element.parentNode.removeChild(element);
      }
    }, 5000);
  }

  simulateCanvasExtraction(): void {
    const canvas = document.createElement('canvas');
    canvas.width = 100;
    canvas.height = 100;
    canvas.style.display = 'none';
    document.body.appendChild(canvas);
    
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = 'red';
      ctx.fillRect(0, 0, 100, 100);
      
      // Simulate multiple data extractions
      for (let i = 0; i < 10; i++) {
        setTimeout(() => {
          canvas.toDataURL();
        }, i * 100);
      }
    }
    
    // Clean up
    setTimeout(() => {
      if (canvas.parentNode) {
        canvas.parentNode.removeChild(canvas);
      }
    }, 2000);
  }

  simulateClipboardAccess(): void {
    if (navigator.clipboard && navigator.clipboard.readText) {
      // Simulate multiple clipboard reads
      for (let i = 0; i < 5; i++) {
        setTimeout(() => {
          navigator.clipboard.readText().catch(() => {
            // Ignore errors - we're just testing detection
          });
        }, i * 200);
      }
    }
  }

  addSuspiciousScript(): void {
    const script = document.createElement('script');
    script.setAttribute('data-suspicious', 'true');
    script.setAttribute('src', 'chrome-extension://fake-extension-id/content.js');
    script.textContent = '// Suspicious script content';
    
    document.head.appendChild(script);
    
    // Remove after 3 seconds
    setTimeout(() => {
      if (script.parentNode) {
        script.parentNode.removeChild(script);
      }
    }, 3000);
  }

  simulateContentReading(): void {
    // Create elements that simulate content reading
    const reader = document.createElement('div');
    reader.setAttribute('data-content-reader', 'true');
    reader.className = 'content-reader-simulation';
    reader.innerHTML = 'Reading page content...';
    reader.style.cssText = 'position: fixed; bottom: 10px; left: 10px; background: orange; padding: 8px; border-radius: 4px; z-index: 9999;';
    
    document.body.appendChild(reader);
    
    // Simulate reading various page elements
    const elements = document.querySelectorAll('*');
    let readCount = 0;
    
    const readInterval = setInterval(() => {
      if (readCount < 20 && readCount < elements.length) {
        const element = elements[readCount];
        // Simulate accessing element content
        const content = element.textContent;
        readCount++;
      } else {
        clearInterval(readInterval);
        if (reader.parentNode) {
          reader.parentNode.removeChild(reader);
        }
      }
    }, 100);
  }

  clearTestElements(): void {
    // Remove all dynamically created test elements
    const dynamicElements = document.querySelectorAll('.dynamic-extension-element, .content-reader-simulation');
    dynamicElements.forEach(element => {
      if (element.parentNode) {
        element.parentNode.removeChild(element);
      }
    });
    
    // Clear the test container
    if (this.testElementsContainer) {
      this.testElementsContainer.innerHTML = '';
    }
  }
}