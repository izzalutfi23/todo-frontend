import Dialog from '../ui/Dialog'

interface ShortcutDialogProps {
  open: boolean
  onClose: () => void
}

const shortcuts = [
  { keys: ['N'], label: 'Buka tambah tugas cepat' },
  { keys: ['/'], label: 'Fokus ke pencarian di halaman Tugas atau Catatan' },
  { keys: ['?'], label: 'Buka daftar pintasan ini' },
  { keys: ['Esc'], label: 'Tutup dialog atau menu' },
  { keys: ['Tab'], label: 'Pindah fokus antar kontrol' },
  { keys: ['Enter'], label: 'Jalankan aksi yang difokuskan' },
]

export default function ShortcutDialog({ open, onClose }: ShortcutDialogProps) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Pintasan Keyboard"
      description="Bekerja lebih cepat tanpa meninggalkan keyboard."
      size="sm"
    >
      <div className="nt-shortcuts">
        {shortcuts.map((shortcut) => (
          <div className="nt-shortcut-row" key={shortcut.label}>
            <span className="nt-shortcut-row__label">{shortcut.label}</span>
            <span>
              {shortcut.keys.map((key) => (
                <kbd className="nt-kbd" key={key}>
                  {key}
                </kbd>
              ))}
            </span>
          </div>
        ))}
      </div>

      <p className="nt-field-hint" style={{ margin: '18px 0 0' }}>
        Pintasan tambahan akan tersedia setelah fitur command palette dirilis.
      </p>
    </Dialog>
  )
}
