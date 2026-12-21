export function createVoiceControls({ input, status, onTranscript }) {
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  let recognition = null;
  let listening = false;
  if (Recognition) {
    recognition = new Recognition();
    recognition.lang = 'en-US';
    recognition.interimResults = false;
    recognition.onstart = () => { listening = true; status.textContent = 'Listening… speak now'; };
    recognition.onend = () => { listening = false; status.textContent = 'Text mode · Enter to send'; };
    recognition.onerror = () => { listening = false; status.textContent = 'Voice input was not available'; };
    recognition.onresult = (event) => { const transcript = event.results?.[0]?.[0]?.transcript || ''; input.value = `${input.value} ${transcript}`.trim(); onTranscript?.(transcript); };
  }
  return {
    supported: Boolean(recognition),
    toggle() {
      if (!recognition) { status.textContent = 'This browser does not support voice input'; return false; }
      if (listening) recognition.stop(); else recognition.start();
      return true;
    },
    speak(text) {
      if (!('speechSynthesis' in window)) { status.textContent = 'Speech output is not supported here'; return false; }
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'en-US';
      window.speechSynthesis.speak(utterance);
      status.textContent = 'Speaking response';
      utterance.onend = () => { status.textContent = 'Text mode · Enter to send'; };
      return true;
    }
  };
}
