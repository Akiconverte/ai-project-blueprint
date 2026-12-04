import { Camera, Image as ImageIcon, Link as LinkIcon, Trash2, Upload } from 'lucide-react';
import React, { useRef, useState } from 'react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';

interface ImageUploadFieldProps {
  label?: string;
  value?: string;
  onChange: (dataUrlOrUrl: string) => void;
  aspectRatio?: 'square' | 'video' | 'banner';
  placeholderText?: string;
}

export function ImageUploadField({
  label = 'Foto / Imagem',
  value,
  onChange,
  aspectRatio = 'square',
  placeholderText = 'Selecione ou solte a imagem aqui',
}: ImageUploadFieldProps) {
  const [modoUrl, setModoUrl] = useState(false);
  const [urlInput, setUrlInput] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast.error('Por favor, selecione um arquivo de imagem válido (PNG, JPG, WebP).');
      return;
    }

    // 5MB limit
    if (file.size > 5 * 1024 * 1024) {
      toast.error('A imagem deve ter no máximo 5MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const result = event.target?.result as string;
      if (result) {
        onChange(result);
        toast.success('Foto carregada com sucesso!');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleUrlSubmit = () => {
    if (!urlInput.trim()) return;
    onChange(urlInput.trim());
    toast.success('Imagem aplicada via link!');
    setModoUrl(false);
    setUrlInput('');
  };

  const aspectClass =
    aspectRatio === 'banner'
      ? 'aspect-[21/9] max-h-48'
      : aspectRatio === 'video'
      ? 'aspect-video max-h-48'
      : 'aspect-square size-32';

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <label className="text-xs font-semibold text-slate-700">{label}</label>
        <button
          type="button"
          onClick={() => setModoUrl(!modoUrl)}
          className="text-[11px] font-bold text-[#7366ff] hover:underline flex items-center gap-1"
        >
          {modoUrl ? (
            <>
              <Camera className="size-3" /> Subir do Computador
            </>
          ) : (
            <>
              <LinkIcon className="size-3" /> Colar Link Web
            </>
          )}
        </button>
      </div>

      {modoUrl ? (
        <div className="flex gap-2">
          <input
            type="url"
            placeholder="https://exemplo.com/foto.jpg"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            className="flex-1 h-9 px-3 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#7366ff]"
          />
          <Button
            type="button"
            size="sm"
            onClick={handleUrlSubmit}
            className="h-9 px-3 bg-[#7366ff] hover:bg-[#6254f5] text-white text-xs font-bold rounded-xl"
          >
            Aplicar
          </Button>
        </div>
      ) : value ? (
        <div className="relative group rounded-2xl overflow-hidden border border-[#e6edef] bg-slate-50 flex items-center justify-center">
          <div className={`${aspectClass} w-full overflow-hidden flex items-center justify-center bg-slate-900/5`}>
            <img
              src={value}
              alt="Preview"
              className="w-full h-full object-cover"
            />
          </div>

          <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => fileInputRef.current?.click()}
              className="bg-white/90 hover:bg-white text-slate-800 text-xs font-bold h-8 rounded-xl shadow-xs"
            >
              <Upload className="size-3.5 mr-1" /> Trocar Foto
            </Button>
            <Button
              type="button"
              size="sm"
              variant="destructive"
              onClick={() => onChange('')}
              className="text-xs font-bold h-8 rounded-xl"
            >
              <Trash2 className="size-3.5 mr-1" /> Remover
            </Button>
          </div>
        </div>
      ) : (
        <div
          onClick={() => fileInputRef.current?.click()}
          className={`cursor-pointer border-2 border-dashed border-slate-200 hover:border-[#7366ff] rounded-2xl p-4 flex flex-col items-center justify-center text-center gap-2 bg-slate-50 hover:bg-[#7366ff]/5 transition-all ${
            aspectRatio === 'banner' ? 'h-32' : aspectRatio === 'video' ? 'h-32' : 'h-32'
          }`}
        >
          <div className="size-10 rounded-full bg-[#7366ff]/10 text-[#7366ff] flex items-center justify-center">
            <Upload className="size-5" />
          </div>
          <div>
            <p className="text-xs font-bold text-slate-700">{placeholderText}</p>
            <p className="text-[10px] text-slate-400">PNG, JPG ou WebP (máx. 5MB)</p>
          </div>
        </div>
      )}

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileChange}
        className="hidden"
      />
    </div>
  );
}
