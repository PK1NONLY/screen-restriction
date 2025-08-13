# TensorFlow.js Models

This directory is intended for custom TensorFlow.js models for content detection.

## Model Files

Place your trained models here:
- `content-detection-model.json` - Main model architecture
- `content-detection-model.bin` - Model weights

## Training Data

The model should be trained to detect:
1. Browser extension UI elements
2. Screen recording application interfaces
3. Suspicious web application elements
4. Content extraction tools
5. Automation software interfaces

## Model Architecture

Recommended architecture:
- Input: 224x224x3 image tensor
- Output: Classification probabilities for different threat types
- Base model: MobileNetV2 for efficiency

## Usage

The ContentDetectionService will automatically load the model if available:
```typescript
this.model = await tf.loadLayersModel('/assets/models/content-detection-model.json');
```

If no custom model is found, the service falls back to heuristic-based detection.