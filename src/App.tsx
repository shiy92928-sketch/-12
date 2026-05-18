import { useState, useRef, useEffect } from 'react';
import { Upload, X, CheckCircle2, MonitorDown, Trash2, Settings2, ArrowLeft } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

type AppState = 'idle' | 'preview' | 'pinned';

const DEFAULT_VIDEO = 'https://storage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4';

const getInitialVideoUrl = () => {
  if (typeof window !== 'undefined') {
    const params = new URLSearchParams(window.location.search);
    return params.get('video') || params.get('url') || DEFAULT_VIDEO;
  }
  return DEFAULT_VIDEO;
};

export default function App() {
  const [appState, setAppState] = useState<AppState>('pinned');
  const [isControlPanelOpen, setIsControlPanelOpen] = useState(false);
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(getInitialVideoUrl);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    // Cleanup generated object URL to prevent memory leaks when component unmounts or video changes
    return () => {
      if (videoUrl && videoUrl.startsWith('blob:')) {
        URL.revokeObjectURL(videoUrl);
      }
    };
  }, [videoUrl]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && file.type.startsWith('video/')) {
      if (videoUrl && videoUrl.startsWith('blob:')) {
        URL.revokeObjectURL(videoUrl);
      }
      const url = URL.createObjectURL(file);
      setVideoFile(file);
      setVideoUrl(url);
      setAppState('preview');
    }
  };

  const clearVideo = () => {
    if (videoUrl && videoUrl.startsWith('blob:')) {
      URL.revokeObjectURL(videoUrl);
    }
    setVideoFile(null);
    setVideoUrl(null);
    setAppState('idle');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const confirmPin = () => {
    setAppState('pinned');
    setIsControlPanelOpen(false);
  };

  const returnToUploadMode = () => {
    clearVideo(); // Transition to idle
    setIsControlPanelOpen(false);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.delete('video');
      url.searchParams.delete('url');
      window.history.replaceState({}, '', url.pathname + url.search);
    }
  };

  const videoDisplayName = videoFile?.name || (videoUrl === DEFAULT_VIDEO ? 'Default Video' : 'External Video');

  return (
    <div className="relative min-h-screen bg-neutral-950 text-neutral-100 font-sans overflow-hidden font-sans">
      {/* Background layer to keep things dark */}
      <div className="absolute inset-0 bg-neutral-950 -z-20" />

      <AnimatePresence mode="wait">
        {/* === IDLE STATE (UPLOAD) === */}
        {appState === 'idle' && (
          <motion.div
            key="idle"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="flex flex-col items-center justify-center min-h-screen p-6"
          >
            <div className="text-center mb-8">
              <h1 className="text-4xl font-bold tracking-tight mb-2 text-white">Video Pinner</h1>
              <p className="text-neutral-400">Upload any video to pin it to your screen.</p>
            </div>

            <div
              onClick={() => fileInputRef.current?.click()}
              className="w-full max-w-xl group relative flex flex-col items-center justify-center p-12 border-2 border-dashed border-neutral-800 rounded-3xl bg-neutral-900/50 hover:bg-neutral-900 hover:border-neutral-600 transition-all cursor-pointer overflow-hidden"
            >
              <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/5 to-purple-500/5 opacity-0 group-hover:opacity-100 transition-opacity" />
              <div className="p-4 bg-neutral-800 rounded-full mb-4 group-hover:scale-110 transition-transform">
                <Upload className="w-8 h-8 text-indigo-400" />
              </div>
              <h3 className="text-xl font-medium mb-1">Click to upload video</h3>
              <p className="text-sm text-neutral-500">No restrictions. Any valid format.</p>
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileChange}
                accept="video/*"
                className="hidden"
              />
            </div>
          </motion.div>
        )}

        {/* === PREVIEW STATE (CONFIRMATION) === */}
        {appState === 'preview' && videoUrl && (
          <motion.div
            key="preview"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, y: 20 }}
            className="flex flex-col items-center justify-center min-h-screen p-6"
          >
            <div className="w-full max-w-4xl flex flex-col items-center space-y-6">
              <div className="text-center">
                <h2 className="text-2xl font-bold">Preview Video</h2>
                <p className="text-neutral-400 text-sm mt-1">Review your video and confirm to pin it.</p>
              </div>

              <div className="relative w-full aspect-video rounded-2xl overflow-hidden bg-black shadow-2xl ring-1 ring-white/10">
                <video
                  src={videoUrl}
                  controls
                  className="w-full h-full object-contain"
                />
              </div>

              <div className="flex flex-wrap items-center justify-center gap-4 w-full">
                <button
                  onClick={clearVideo}
                  className="flex items-center gap-2 px-6 py-3 rounded-full bg-neutral-800 hover:bg-neutral-700 text-white font-medium transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                  Discard
                </button>
                <button
                  onClick={confirmPin}
                  className="flex items-center gap-2 px-8 py-3 rounded-full bg-indigo-600 hover:bg-indigo-500 text-white font-semibold transition-all hover:scale-105 shadow-lg shadow-indigo-500/25"
                >
                  <CheckCircle2 className="w-5 h-5" />
                  Confirm & Pin Video
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* === PINNED STATE === */}
      {/* Pinned video renders outside AnimatePresence so it can persist and transition uniquely */}
      <AnimatePresence>
        {appState === 'pinned' && videoUrl && (
          <motion.div
            key="pinned-video"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-0 flex items-center justify-center bg-black"
          >
            <video
              src={videoUrl}
              controls
              autoPlay
              loop
              muted
              playsInline
              className="w-full h-full object-contain"
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Pinned State Control Panel */}
      <AnimatePresence>
        {appState === 'pinned' && (
          <motion.div
            key="pinned-controls-container"
            className="fixed top-6 right-6 z-50 flex items-center justify-end"
          >
            <AnimatePresence mode="wait">
              {isControlPanelOpen ? (
                <motion.div
                  key="panel-open"
                  initial={{ opacity: 0, x: 20, scale: 0.9 }}
                  animate={{ opacity: 1, x: 0, scale: 1 }}
                  exit={{ opacity: 0, x: 20, scale: 0.9 }}
                  className="flex items-center gap-6 px-6 py-4 bg-neutral-900/80 backdrop-blur-md rounded-2xl ring-1 ring-white/10 shadow-2xl"
                >
                  <div className="flex flex-col items-start pr-6 border-r border-white/10">
                    <span className="text-xs uppercase tracking-wide text-neutral-400 font-semibold mb-0.5 mt-0.5">Control Panel</span>
                    <span className="text-sm font-medium text-white truncate max-w-[150px] sm:max-w-[200px]" title={videoDisplayName}>
                      {videoDisplayName}
                    </span>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    <button
                      onClick={returnToUploadMode}
                      className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-medium transition-colors"
                    >
                      <ArrowLeft className="w-4 h-4" />
                      Return to Upload Mode
                    </button>
                    <button 
                      onClick={() => setIsControlPanelOpen(false)}
                      className="p-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-neutral-400 hover:text-white transition-colors"
                      title="Hide Panel"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                </motion.div>
              ) : (
                <motion.div
                  key="panel-closed"
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.8 }}
                >
                  <button
                    onClick={() => setIsControlPanelOpen(true)}
                    className="p-3 bg-neutral-900/50 hover:bg-neutral-900/80 backdrop-blur-md rounded-2xl ring-1 ring-white/10 shadow-xl text-white transition-all hover:scale-105"
                    title="Open Control Panel"
                  >
                    <Settings2 className="w-6 h-6" />
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
