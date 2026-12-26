// راه دوم صدا: برای مرورگرهایی که انکودر/دیکودر صدا ندارن (سافاری زیر ۲۶)
// فقط وقتی لازمه بارگذاری می‌شه؛ رو بقیه‌ی دستگاه‌ها هیچ کاری نمی‌کنه
let ready = null;

export function ensureAudioCodecs(lib) {
  return ready || (ready = register(lib));
}

async function register(lib) {
  if (typeof AudioDecoder === 'undefined') {
    await registerDecoder(lib);
    await registerMp3(lib);
  }
  if (typeof AudioEncoder === 'undefined') (await import('../vendor/aac/aac-encoder.mjs')).registerAacEncoder();
}

async function registerDecoder(lib) {
  const { decoder } = await import('../vendor/aac/decode-aac.js');

  class WasmAacDecoder extends lib.CustomAudioDecoder {
    static supports(codec) { return codec === 'aac'; }

    async init() {
      const asc = this.config.description;
      // بدون توضیح کدک یعنی فایل AAC خام (ADTS) که خودش سرآیند داره
      this.core = await decoder(asc ? { asc: toBytes(asc) } : undefined);
    }

    decode(packet) {
      const { channelData, sampleRate } = this.core.decode(packet.data);
      if (!channelData.length || !channelData[0].length) return;
      const frames = channelData[0].length;
      const data = new Float32Array(frames * channelData.length);
      channelData.forEach((plane, i) => data.set(plane, i * frames));
      this.onSample(new lib.AudioSample({
        data, format: 'f32-planar', numberOfChannels: channelData.length, sampleRate, timestamp: packet.timestamp
      }));
    }

    flush() {}
    close() { this.core.free(); }
  }

  lib.registerDecoder(WasmAacDecoder);
}

async function registerMp3(lib) {
  // فایل آماده خودش رو روی globalThis می‌ذاره
  await import('../vendor/mp3/mpg123-decoder.min.js');
  const { MPEGDecoder } = globalThis['mpg123-decoder'];

  class WasmMp3Decoder extends lib.CustomAudioDecoder {
    static supports(codec) { return codec === 'mp3'; }

    async init() {
      this.core = new MPEGDecoder();
      await this.core.ready;
    }

    decode(packet) {
      const { channelData, samplesDecoded, sampleRate } = this.core.decodeFrame(packet.data);
      if (!samplesDecoded) return;
      const data = new Float32Array(samplesDecoded * channelData.length);
      channelData.forEach((plane, i) => data.set(plane, i * samplesDecoded));
      this.onSample(new lib.AudioSample({
        data, format: 'f32-planar', numberOfChannels: channelData.length, sampleRate, timestamp: packet.timestamp
      }));
    }

    flush() {}
    close() { this.core.free(); }
  }

  lib.registerDecoder(WasmMp3Decoder);
}

const toBytes = (d) => (ArrayBuffer.isView(d) ? new Uint8Array(d.buffer, d.byteOffset, d.byteLength) : new Uint8Array(d));
