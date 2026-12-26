Speech models for automatic subtitles (optional folder).

Easiest way (Windows): double-click download-models.bat in the app folder.

The app downloads the model by itself the first time (needs internet, ~80 MB for "fast", ~250 MB for "accurate").
If the download is blocked (filtering), copy the model files here by hand instead, keeping this exact layout:

  models/onnx-community/whisper-base/config.json
  models/onnx-community/whisper-base/generation_config.json
  models/onnx-community/whisper-base/preprocessor_config.json
  models/onnx-community/whisper-base/tokenizer.json
  models/onnx-community/whisper-base/tokenizer_config.json
  models/onnx-community/whisper-base/onnx/encoder_model_quantized.onnx
  models/onnx-community/whisper-base/onnx/decoder_model_merged_quantized.onnx

(same for whisper-small). Files come from huggingface.co/onnx-community/whisper-base (Files tab).
Do NOT delete this folder while subtitles are in use; it is safe to delete otherwise.
