import { useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Upload, X, Check } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { Button } from "@/components/ui/button";

const UploadPage = () => {
  const { addPhotos } = useApp();
  const navigate = useNavigate();
  const [files, setFiles] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [dragOver, setDragOver] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploaded, setUploaded] = useState(false);

  const handleFiles = useCallback((newFiles: FileList | File[]) => {
    const fileArray = Array.from(newFiles).filter(f => f.type.startsWith("image/"));
    setFiles(prev => [...prev, ...fileArray]);
    fileArray.forEach(file => {
      const reader = new FileReader();
      reader.onload = e => setPreviews(prev => [...prev, e.target?.result as string]);
      reader.readAsDataURL(file);
    });
  }, []);

  const removeFile = (index: number) => {
    setFiles(prev => prev.filter((_, i) => i !== index));
    setPreviews(prev => prev.filter((_, i) => i !== index));
  };

  const handleUpload = async () => {
    if (files.length === 0) return;
    setUploading(true);
    await addPhotos(files);
    setUploaded(true);
    setUploading(false);
    setTimeout(() => navigate("/photos"), 1500);
  };

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    handleFiles(e.dataTransfer.files);
  }, [handleFiles]);

  if (uploaded) {
    return (
      <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="text-center py-20">
        <div className="w-16 h-16 rounded-full gradient-warm flex items-center justify-center mx-auto mb-4"><Check className="w-8 h-8 text-primary-foreground" /></div>
        <h2 className="text-xl font-display font-bold">Uploaded!</h2>
        <p className="text-sm text-muted-foreground mt-1">{files.length} photos added to your vault</p>
      </motion.div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto">
      <h1 className="text-2xl font-display font-bold mb-6">Upload Photos</h1>
      <div
        onDragOver={e => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        onClick={() => document.getElementById("file-input")?.click()}
        className={`relative border-2 border-dashed rounded-2xl p-12 text-center cursor-pointer transition-all ${dragOver ? "border-primary bg-accent" : "border-border hover:border-primary/50 hover:bg-accent/50"}`}
      >
        <input id="file-input" type="file" accept="image/*" multiple className="hidden" onChange={e => e.target.files && handleFiles(e.target.files)} />
        <Upload className="w-10 h-10 mx-auto mb-3 text-muted-foreground" />
        <p className="font-medium">Drop photos here or click to browse</p>
        <p className="text-sm text-muted-foreground mt-1">JPG, PNG • Multiple files supported</p>
      </div>
      {previews.length > 0 && (
        <div className="mt-6">
          <p className="text-sm font-medium mb-3">{files.length} photos selected</p>
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
            {previews.map((src, i) => (
              <div key={i} className="relative aspect-square rounded-xl overflow-hidden group">
                <img src={src} alt="" className="w-full h-full object-cover" />
                <button onClick={() => removeFile(i)} className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-destructive text-destructive-foreground flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
          <Button className="w-full mt-4 rounded-xl gradient-warm border-0 text-primary-foreground hover:opacity-90" onClick={handleUpload} disabled={uploading}>
            {uploading ? "Uploading..." : `Upload ${files.length} Photos`}
          </Button>
        </div>
      )}
    </div>
  );
};

export default UploadPage;
