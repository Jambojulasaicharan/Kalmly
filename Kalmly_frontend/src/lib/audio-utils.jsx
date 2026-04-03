export const blobToArrayBuffer = async (blob) => {
    return await blob.arrayBuffer();
  };

  export const arrayBufferToBlob = (buffer, type = "audio/wav") => {
    return new Blob([buffer], { type });
  };

  export const arrayBufferToBase64 = (buffer) => {
    let binary = "";
    let bytes = new Uint8Array(buffer);
  
    for (let i = 0; i < bytes.byteLength; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
  
    return btoa(binary);
  };
  export const base64ToArrayBuffer = (base64) => {
    const binaryString = atob(base64);
    const len = binaryString.length;
    const bytes = new Uint8Array(len);
  
    for (let i = 0; i < len; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }
  
    return bytes.buffer;
  };
  export const downsampleBuffer = (buffer, inputSampleRate, outputSampleRate) => {
    if (outputSampleRate === inputSampleRate) return buffer;
  
    const sampleRateRatio = inputSampleRate / outputSampleRate;
    const newLength = Math.round(buffer.length / sampleRateRatio);
    const result = new Float32Array(newLength);
  
    let offsetResult = 0;
    let offsetBuffer = 0;
  
    while (offsetResult < result.length) {
      const nextOffsetBuffer = Math.round((offsetResult + 1) * sampleRateRatio);
  
      let accum = 0;
      let count = 0;
  
      for (let i = offsetBuffer; i < nextOffsetBuffer; i++) {
        accum += buffer[i];
        count++;
      }
  
      result[offsetResult] = accum / count;
  
      offsetResult++;
      offsetBuffer = nextOffsetBuffer;
    }
  
    return result;
  };
  // 🔥 Silence detection (simple version)
export const isSilent = (buffer, threshold = 0.01) => {
    const data = new Uint8Array(buffer);
  
    for (let i = 0; i < data.length; i++) {
      if (Math.abs(data[i] / 128 - 1) > threshold) {
        return false;
      }
    }
  
    return true;
  };