import dotenv from 'dotenv';

dotenv.config();

const parsedTimeout = Number(process.env.SARVAM_TIMEOUT_MS);

export const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  mongodbUri: process.env.MONGODB_URI?.trim() || '',
  sarvamApiKey: process.env.SARVAM_API_KEY?.trim() || '',
  sarvamModelId: process.env.SARVAM_MODEL_ID?.trim() || 'sarvam-105b',
  sarvamEndpoint: 'https://api.sarvam.ai/v2/chat/completions',
  sarvamTimeoutMs:
    Number.isFinite(parsedTimeout) && parsedTimeout >= 5000 ? parsedTimeout : 60000,
  sarvamSttModelId: process.env.SARVAM_STT_MODEL_ID?.trim() || 'saaras:v4',
  sarvamSttTimeoutMs:
    Number.isFinite(parsedTimeout) && parsedTimeout >= 5000 ? parsedTimeout : 60000,
  sarvamTtsEnglishSpeaker:
    process.env.SARVAM_TTS_EN_SPEAKER?.trim() || 'ishita_enhi_companion',
  sarvamTtsKannadaSpeaker:
    process.env.SARVAM_TTS_KN_SPEAKER?.trim() || 'chaitra_kn_conversation',
  sarvamVoiceAgentApiKey: process.env.SARVAM_VOICE_AGENT_API_KEY?.trim() || '',
  sarvamVoiceAgentOrgId: process.env.SARVAM_VOICE_AGENT_ORG_ID?.trim() || '',
  sarvamVoiceAgentWorkspaceId: process.env.SARVAM_VOICE_AGENT_WORKSPACE_ID?.trim() || '',
  sarvamVoiceAgentAppId: process.env.SARVAM_VOICE_AGENT_APP_ID?.trim() || '',
};
