/**
 * Test utilities and helpers for the Secure Screen Share application
 */

import { ComponentFixture } from '@angular/core/testing';
import { DebugElement } from '@angular/core';
import { By } from '@angular/platform-browser';

/**
 * Mock MediaStream for testing
 */
export class MockMediaStream {
  private tracks: MockMediaStreamTrack[] = [];

  constructor(tracks: MockMediaStreamTrack[] = []) {
    this.tracks = tracks;
  }

  getVideoTracks(): MockMediaStreamTrack[] {
    return this.tracks.filter(track => track.kind === 'video');
  }

  getAudioTracks(): MockMediaStreamTrack[] {
    return this.tracks.filter(track => track.kind === 'audio');
  }

  getTracks(): MockMediaStreamTrack[] {
    return this.tracks;
  }

  addTrack(track: MockMediaStreamTrack): void {
    this.tracks.push(track);
  }

  removeTrack(track: MockMediaStreamTrack): void {
    const index = this.tracks.indexOf(track);
    if (index > -1) {
      this.tracks.splice(index, 1);
    }
  }
}

/**
 * Mock MediaStreamTrack for testing
 */
export class MockMediaStreamTrack {
  kind: string;
  id: string;
  label: string;
  enabled: boolean = true;
  muted: boolean = false;
  readyState: 'live' | 'ended' = 'live';
  private settings: MediaTrackSettings;
  private eventListeners: { [key: string]: EventListener[] } = {};

  constructor(kind: 'video' | 'audio', settings: MediaTrackSettings = {}) {
    this.kind = kind;
    this.id = `mock-${kind}-track-${Math.random().toString(36).substr(2, 9)}`;
    this.label = `Mock ${kind} track`;
    this.settings = settings;
  }

  getSettings(): MediaTrackSettings {
    return { ...this.settings };
  }

  stop(): void {
    this.readyState = 'ended';
  }

  addEventListener(type: string, listener: EventListener): void {
    if (!this.eventListeners[type]) {
      this.eventListeners[type] = [];
    }
    this.eventListeners[type].push(listener);
  }

  removeEventListener(type: string, listener: EventListener): void {
    if (this.eventListeners[type]) {
      const index = this.eventListeners[type].indexOf(listener);
      if (index > -1) {
        this.eventListeners[type].splice(index, 1);
      }
    }
  }
}

/**
 * Test helper functions
 */
export class TestHelpers {
  /**
   * Setup mock browser APIs for testing
   */
  static setupMockBrowserAPIs(): void {
    // Mock navigator.mediaDevices
    const mockMediaDevices = {
      getDisplayMedia: jasmine.createSpy('getDisplayMedia').and.returnValue(Promise.resolve(new MockMediaStream([
        new MockMediaStreamTrack('video', { width: 1920, height: 1080 })
      ]))),
      enumerateDevices: jasmine.createSpy('enumerateDevices').and.returnValue(Promise.resolve([]))
    };

    Object.defineProperty(navigator, 'mediaDevices', {
      value: mockMediaDevices,
      writable: true,
      configurable: true
    });

    // Mock screen dimensions
    Object.defineProperty(screen, 'width', { value: 1920, writable: true, configurable: true });
    Object.defineProperty(screen, 'height', { value: 1080, writable: true, configurable: true });
  }

  /**
   * Clean up mock DOM elements
   */
  static cleanupMockDOMElements(): void {
    document.querySelectorAll('[data-extension-id]').forEach(el => el.remove());
    document.querySelectorAll('.screen-recorder-indicator').forEach(el => el.remove());
    document.querySelectorAll('iframe[data-suspicious]').forEach(el => el.remove());
    document.querySelectorAll('canvas[data-content-reader]').forEach(el => el.remove());
    document.querySelectorAll('[data-test-element]').forEach(el => el.remove());
  }

  /**
   * Find element by test ID
   */
  static findByTestId(fixture: ComponentFixture<any>, testId: string): DebugElement | null {
    return fixture.debugElement.query(By.css(`[data-testid="${testId}"]`));
  }

  /**
   * Mock TensorFlow.js for testing
   */
  static mockTensorFlow(): any {
    return {
      ready: jasmine.createSpy('ready').and.returnValue(Promise.resolve()),
      loadLayersModel: jasmine.createSpy('loadLayersModel').and.returnValue(Promise.resolve(null)),
      browser: {
        fromPixels: jasmine.createSpy('fromPixels').and.returnValue({
          resizeNearestNeighbor: jasmine.createSpy('resizeNearestNeighbor').and.returnValue({
            expandDims: jasmine.createSpy('expandDims').and.returnValue({
              div: jasmine.createSpy('div').and.returnValue({
                dispose: jasmine.createSpy('dispose')
              })
            })
          })
        })
      }
    };
  }

  /**
   * Mock Tesseract.js for testing
   */
  static mockTesseract(): any {
    return {
      createWorker: jasmine.createSpy('createWorker').and.returnValue(Promise.resolve({
        recognize: jasmine.createSpy('recognize').and.returnValue(Promise.resolve({
          data: { text: 'Sample extracted text with extension content' }
        })),
        terminate: jasmine.createSpy('terminate').and.returnValue(Promise.resolve())
      }))
    };
  }
}