import { useEffect, useRef, useState } from 'react';
import { Plus, Trash2, QrCode, Download, Printer } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { listZones, createZone, deactivateZone } from '../api/zones';
import { Modal } from '../components/ui/Modal';
import { Spinner } from '../components/ui/Spinner';
import type { Zone } from '../types';

const GUEST_BASE_URL = `${window.location.origin}/guest`;

export function Zonas() {
  const [zones, setZones]       = useState<Zone[]>([]);
  const [loading, setLoading]   = useState(true);
  const [saving, setSaving]     = useState(false);
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm]         = useState({ name: '', description: '' });
  const [qrZone, setQrZone]     = useState<Zone | null>(null);
  const qrRef                   = useRef<HTMLDivElement>(null);

  const load = async () => {
    setLoading(true);
    try {
      const data = await listZones();
      setZones(data);
    } catch {}
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const handleCreate = async () => {
    if (!form.name.trim()) return;
    setSaving(true);
    try {
      await createZone({ name: form.name, description: form.description || undefined });
      setShowCreate(false);
      setForm({ name: '', description: '' });
      load();
    } catch {}
    setSaving(false);
  };

  const handleDeactivate = async (z: Zone) => {
    if (!window.confirm(`¿Desactivar la zona "${z.name}"?`)) return;
    await deactivateZone(z.zoneId).catch(() => {});
    load();
  };

  const handleDownloadQR = () => {
    if (!qrZone || !qrRef.current) return;
    const svg = qrRef.current.querySelector('svg');
    if (!svg) return;

    const canvas = document.createElement('canvas');
    const size = 400;
    canvas.width = size;
    canvas.height = size + 60;
    const ctx = canvas.getContext('2d')!;

    // White background
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw QR SVG to canvas
    const svgData = new XMLSerializer().serializeToString(svg);
    const img = new Image();
    img.onload = () => {
      ctx.drawImage(img, 0, 0, size, size);
      // Zone name label
      ctx.fillStyle = '#1e293b';
      ctx.font = 'bold 20px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(qrZone.name, size / 2, size + 38);
      ctx.font = '14px sans-serif';
      ctx.fillStyle = '#64748b';
      ctx.fillText('Escanea para solicitar transporte', size / 2, size + 56);

      const link = document.createElement('a');
      link.download = `QR-${qrZone.name.replace(/\s+/g, '_')}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
    };
    img.src = `data:image/svg+xml;base64,${btoa(unescape(encodeURIComponent(svgData)))}`;
  };

  const handlePrint = () => {
    if (!qrZone || !qrRef.current) return;
    const svg = qrRef.current.querySelector('svg');
    if (!svg) return;
    const svgData = new XMLSerializer().serializeToString(svg);
    const win = window.open('', '_blank');
    if (!win) return;
    win.document.write(`
      <html><head><title>QR ${qrZone.name}</title>
      <style>
        body { display:flex; flex-direction:column; align-items:center; justify-content:center;
               min-height:100vh; margin:0; font-family:sans-serif; background:#fff; }
        h2 { margin:20px 0 4px; font-size:22px; color:#1e293b; }
        p  { margin:0; color:#64748b; font-size:14px; }
      </style></head><body>
        ${svgData}
        <h2>${qrZone.name}</h2>
        <p>Escanea para solicitar transporte · VINV</p>
      </body></html>`);
    win.document.close();
    win.focus();
    setTimeout(() => { win.print(); }, 400);
  };

  const active   = zones.filter((z) => z.isActive);
  const inactive = zones.filter((z) => !z.isActive);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Zonas</h1>
          <p className="text-sm text-gray-500">{active.length} zonas activas</p>
        </div>
        <button
          onClick={() => { setForm({ name: '', description: '' }); setShowCreate(true); }}
          className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
        >
          <Plus size={15} />
          Nueva zona
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center py-12"><Spinner size="lg" /></div>
      ) : (
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-100">
              <tr>
                <th className="text-left px-4 py-3 text-xs font-medium text-gray-500">Nombre</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-gray-500">Descripción</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-gray-500">Estado</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-gray-500">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {[...active, ...inactive].map((z) => (
                <tr key={z.zoneId} className={`hover:bg-gray-50 ${!z.isActive ? 'opacity-50' : ''}`}>
                  <td className="px-4 py-3 font-medium text-gray-900">{z.name}</td>
                  <td className="px-4 py-3 text-gray-500">{z.description ?? '—'}</td>
                  <td className="px-4 py-3">
                    <span className={`text-xs font-medium ${z.isActive ? 'text-green-600' : 'text-gray-400'}`}>
                      {z.isActive ? 'Activa' : 'Inactiva'}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1">
                      {z.isActive && (
                        <button
                          onClick={() => setQrZone(z)}
                          title="Generar código QR"
                          className="p-1.5 rounded hover:bg-blue-50 text-blue-300 hover:text-blue-600 transition-colors"
                        >
                          <QrCode size={15} />
                        </button>
                      )}
                      {z.isActive && (
                        <button
                          onClick={() => handleDeactivate(z)}
                          title="Desactivar zona"
                          className="p-1.5 rounded hover:bg-red-50 text-red-300 hover:text-red-500 transition-colors"
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {zones.length === 0 && (
                <tr>
                  <td colSpan={4} className="text-center py-12 text-gray-400 text-sm">
                    No hay zonas registradas
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Create Modal */}
      {showCreate && (
        <Modal title="Nueva zona" onClose={() => setShowCreate(false)} size="sm">
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Nombre *</label>
              <input
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Ej: Lobby Principal"
                autoFocus
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Descripción</label>
              <textarea
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                rows={2}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                placeholder="Descripción opcional..."
              />
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-gray-100">
              <button
                onClick={() => setShowCreate(false)}
                className="px-4 py-2 text-sm text-gray-600 hover:bg-gray-100 rounded-lg"
              >
                Cancelar
              </button>
              <button
                onClick={handleCreate}
                disabled={!form.name.trim() || saving}
                className="px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
              >
                {saving ? 'Creando...' : 'Crear zona'}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* QR Modal */}
      {qrZone && (
        <Modal
          title={`QR · ${qrZone.name}`}
          onClose={() => setQrZone(null)}
          size="sm"
        >
          <div className="flex flex-col items-center gap-4">
            <div ref={qrRef} className="p-4 bg-white rounded-2xl border border-gray-100 shadow-sm">
              <QRCodeSVG
                value={`${GUEST_BASE_URL}?from=${qrZone.zoneId}`}
                size={240}
                level="M"
                includeMargin
              />
            </div>
            <div className="text-center">
              <p className="font-semibold text-gray-900">{qrZone.name}</p>
              {qrZone.description && (
                <p className="text-sm text-gray-500 mt-0.5">{qrZone.description}</p>
              )}
              <p className="text-xs text-gray-400 mt-1 font-mono break-all">
                {GUEST_BASE_URL}?from={qrZone.zoneId}
              </p>
            </div>
            <p className="text-xs text-center text-gray-400 max-w-xs">
              Coloca este QR físicamente en <strong>{qrZone.name}</strong>.
              Al escanearlo, el huésped verá directamente el formulario de solicitud con esa zona preseleccionada.
            </p>
            <div className="flex gap-3 w-full">
              <button
                onClick={handlePrint}
                className="flex-1 flex items-center justify-center gap-2 border-2 border-gray-200
                  text-gray-700 font-medium py-3 rounded-xl hover:bg-gray-50 text-sm"
              >
                <Printer size={16} />
                Imprimir
              </button>
              <button
                onClick={handleDownloadQR}
                className="flex-1 flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700
                  text-white font-medium py-3 rounded-xl text-sm"
              >
                <Download size={16} />
                Descargar PNG
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
