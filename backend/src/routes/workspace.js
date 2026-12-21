import { Router } from 'express';
import { z } from 'zod';
import { requireUser } from '../middleware/auth.js';
import { requireSupabaseAdmin } from '../services/supabase.js';
import { asyncRoute, parseBody } from '../utils/http.js';

const router = Router();
const projectSchema = z.object({ name: z.string().trim().min(1).max(100), description: z.string().trim().max(1000).optional() });
const noteSchema = z.object({ title: z.string().trim().min(1).max(160), content: z.string().trim().max(20000), projectId: z.string().uuid().nullable().optional() });
router.use(requireUser);

router.get('/projects', asyncRoute(async (req, res) => {
  const { data, error } = await requireSupabaseAdmin().from('projects').select('id,name,description,created_at,updated_at').eq('user_id', req.user.id).order('updated_at', { ascending: false });
  if (error) throw error;
  res.json({ ok: true, projects: data || [] });
}));

router.post('/projects', asyncRoute(async (req, res) => {
  const input = parseBody(projectSchema, req);
  const { data, error } = await requireSupabaseAdmin().from('projects').insert({ user_id: req.user.id, name: input.name, description: input.description || '' }).select('*').single();
  if (error) throw error;
  res.status(201).json({ ok: true, project: data });
}));

router.get('/notes', asyncRoute(async (req, res) => {
  const { data, error } = await requireSupabaseAdmin().from('notes').select('id,title,content,project_id,created_at,updated_at').eq('user_id', req.user.id).order('updated_at', { ascending: false }).limit(100);
  if (error) throw error;
  res.json({ ok: true, notes: data || [] });
}));

router.post('/notes', asyncRoute(async (req, res) => {
  const input = parseBody(noteSchema, req);
  const { data, error } = await requireSupabaseAdmin().from('notes').insert({ user_id: req.user.id, title: input.title, content: input.content, project_id: input.projectId || null }).select('*').single();
  if (error) throw error;
  res.status(201).json({ ok: true, note: data });
}));

router.get('/files', asyncRoute(async (req, res) => {
  const { data, error } = await requireSupabaseAdmin().from('files').select('id,name,storage_path,mime_type,size_bytes,created_at').eq('user_id', req.user.id).order('created_at', { ascending: false }).limit(100);
  if (error) throw error;
  res.json({ ok: true, files: data || [] });
}));

router.post('/files/sign-upload', asyncRoute(async (req, res) => {
  const input = z.object({ name: z.string().trim().min(1).max(200), mimeType: z.string().trim().max(150), sizeBytes: z.number().int().positive().max(25 * 1024 * 1024) }).parse(req.body);
  const safeName = input.name.replace(/[^a-zA-Z0-9._-]/g, '_');
  const path = `${req.user.id}/${crypto.randomUUID()}-${safeName}`;
  const supabase = requireSupabaseAdmin();
  const { data: signed, error: signedError } = await supabase.storage.from('zelqio-files').createSignedUploadUrl(path);
  if (signedError) throw signedError;
  const { data: file, error } = await supabase.from('files').insert({ user_id: req.user.id, name: input.name, storage_path: path, mime_type: input.mimeType, size_bytes: input.sizeBytes }).select('*').single();
  if (error) throw error;
  res.status(201).json({ ok: true, file, upload: signed });
}));

export default router;
