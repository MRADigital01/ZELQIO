import { Router } from 'express';
import { z } from 'zod';
import { requireUser } from '../middleware/auth.js';
import { requireSupabaseAdmin } from '../services/supabase.js';
import { generateReply } from '../services/gemini.js';
import { asyncRoute, parseBody, cleanText } from '../utils/http.js';

const router = Router();
const messageSchema = z.object({ message: z.string().trim().min(1).max(12000), conversationId: z.string().uuid().optional(), projectId: z.string().uuid().nullable().optional(), language: z.string().trim().max(32).default('auto') });

router.use(requireUser);

router.get('/conversations', asyncRoute(async (req, res) => {
  const supabase = requireSupabaseAdmin();
  const { data, error } = await supabase.from('conversations').select('id,title,project_id,created_at,updated_at').eq('user_id', req.user.id).order('updated_at', { ascending: false }).limit(50);
  if (error) throw error;
  res.json({ ok: true, conversations: data || [] });
}));

router.get('/conversations/:id/messages', asyncRoute(async (req, res) => {
  const supabase = requireSupabaseAdmin();
  const { data, error } = await supabase.from('messages').select('id,role,content,created_at').eq('conversation_id', req.params.id).eq('user_id', req.user.id).order('created_at', { ascending: true }).limit(200);
  if (error) throw error;
  res.json({ ok: true, messages: data || [] });
}));

router.post('/messages', asyncRoute(async (req, res) => {
  const input = parseBody(messageSchema, req);
  const supabase = requireSupabaseAdmin();
  let conversationId = input.conversationId;
  if (!conversationId) {
    const { data: conversation, error } = await supabase.from('conversations').insert({ user_id: req.user.id, project_id: input.projectId || null, title: cleanText(input.message, 80) }).select('id').single();
    if (error) throw error;
    conversationId = conversation.id;
  }
  const { data: history, error: historyError } = await supabase.from('messages').select('role,content').eq('conversation_id', conversationId).eq('user_id', req.user.id).order('created_at', { ascending: false }).limit(8);
  if (historyError) throw historyError;
  const { data: userMessage, error: insertError } = await supabase.from('messages').insert({ conversation_id: conversationId, user_id: req.user.id, role: 'user', content: input.message }).select('id,role,content,created_at').single();
  if (insertError) throw insertError;
  const reply = await generateReply({ message: input.message, history: (history || []).reverse(), language: input.language });
  const { data: assistantMessage, error: assistantError } = await supabase.from('messages').insert({ conversation_id: conversationId, user_id: req.user.id, role: 'assistant', content: reply }).select('id,role,content,created_at').single();
  if (assistantError) throw assistantError;
  await supabase.from('conversations').update({ updated_at: new Date().toISOString() }).eq('id', conversationId).eq('user_id', req.user.id);
  res.json({ ok: true, conversationId, messages: [userMessage, assistantMessage] });
}));

export default router;
