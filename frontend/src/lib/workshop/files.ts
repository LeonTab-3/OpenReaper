/** Your projects: a folder each in the Files app (App/Projects.swift). */
import { invoke } from '@tauri-apps/api/core';

export type TextFile = { path: string; text: string };
export type Project = { name: string; files: string[] };

const isRecord = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null;
const list = (x: unknown): Record<string, unknown>[] => (Array.isArray(x) ? x.filter(isRecord) : []);
const call = async (command: string, args: object = {}): Promise<Record<string, unknown>> => {
  const got: unknown = await invoke(`plugin:reapercommand|project${command}`, { ...args });
  return isRecord(got) ? got : {};
};

export const listProjects = async (): Promise<Project[]> =>
  list((await call('list')).projects).flatMap((p) => (typeof p.name === 'string' && Array.isArray(p.files) ? [{ name: p.name, files: p.files.filter((f): f is string => typeof f === 'string') }] : []));

export const readProject = async (project: string): Promise<TextFile[]> =>
  list((await call('read', { project })).files).flatMap((f) => (typeof f.path === 'string' && typeof f.text === 'string' ? [{ path: f.path, text: f.text }] : []));

/** The name it got: a new project never replaces an old one. */
export async function saveProject(project: string, files: TextFile[], isNew: boolean): Promise<string> {
  const { project: name } = await call('save', { project, files, isNew });
  return typeof name === 'string' ? name : project;
}
export const addPicture = async (project: string, path: string, data: string): Promise<void> => void (await call('save', { project, files: [{ path, data }], isNew: false }));
export const deleteProject = async (project: string): Promise<void> => void (await call('delete', { project }));
export const showProject = async (project: string): Promise<void> => void (await call('show', { project }));
export const shareProject = async (project: string): Promise<void> => void (await call('share', { project }));

const LONGEST_SIDE = 1600; // pixels: sharp on every screen, and small enough for a page
/** Your photo, small enough for a web page, under a name code can use. */
export async function shrunk(photo: File): Promise<{ path: string; data: string }> {
  const picture = await createImageBitmap(photo);
  const scale = Math.min(1, LONGEST_SIDE / Math.max(picture.width, picture.height));
  const canvas = Object.assign(document.createElement('canvas'), { width: Math.round(picture.width * scale), height: Math.round(picture.height * scale) });
  canvas.getContext('2d')?.drawImage(picture, 0, 0, canvas.width, canvas.height);
  picture.close();
  const url = canvas.toDataURL('image/jpeg', 0.85);
  return { path: pictureName(photo.name), data: url.slice(url.indexOf(',') + 1) };
}
export const pictureName = (name: string): string => `bilder/${name.replace(/\.[^.]*$/, '').toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'bild'}.jpg`;
