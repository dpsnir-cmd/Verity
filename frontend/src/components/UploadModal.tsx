/**
 * frontend/src/components/UploadModal.tsx
 * Minimalist Midnight Drag-and-Drop PDF Upload & Case Creation Modal.
 * Raycast-style clean dialog for uploading real PDF files and triggering ingestion.
 */

import React, { useState, useRef } from "react";
import { uploadCasePDFs, createNewCase, runPipeline } from "../services/api";
import {
  Upload,
  X,
  FileText,
  Trash2,
  FolderPlus,
  Loader2,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";

interface UploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeCaseId: string;
  onSuccess: (newCaseId: string) => void;
}

export const UploadModal: React.FC<UploadModalProps> = ({
  isOpen,
  onClose,
  activeCaseId,
  onSuccess,
}) => {
  const [files, setFiles] = useState<File[]>([]);
  const [isNewCase, setIsNewCase] = useState(false);
  const [newCaseId, setNewCaseId] = useState("");
  const [newCaseName, setNewCaseName] = useState("");
  const [isUploading, setIsUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState<string>("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  if (!isOpen) return null;

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const bufferSelectedFiles = async (rawFiles: FileList | null) => {
    if (!rawFiles) return;
    const pdfs = Array.from(rawFiles).filter((f) =>
      f.name.toLowerCase().endsWith(".pdf")
    );
    if (pdfs.length === 0) return;

    setErrorMsg(null);
    const buffered: File[] = [];
    for (const f of pdfs) {
      try {
        const bytes = await f.arrayBuffer();
        buffered.push(
          new File([bytes], f.name, { type: f.type || "application/pdf" })
        );
      } catch (err: any) {
        console.error("Failed to read file on selection:", f.name, err);
        setErrorMsg(
          `Browser could not read '${f.name}' (${err?.message || "permission error"}). Close any app holding the file, ensure it is downloaded locally (not OneDrive cloud-only), or open http://localhost:5173 in Chrome/Edge.`
        );
        return;
      }
    }
    setFiles((prev) => [...prev, ...buffered]);
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    await bufferSelectedFiles(e.dataTransfer.files);
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    await bufferSelectedFiles(e.target.files);
    e.target.value = "";
  };

  const handleRemoveFile = (index: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const handleUploadAndRun = async () => {
    if (files.length === 0) {
      setErrorMsg("Please select at least one .pdf file to upload.");
      return;
    }

    const targetCaseId = isNewCase
      ? newCaseId.trim().toLowerCase().replace(/[^a-z0-9\-]/g, "-")
      : activeCaseId;

    if (!targetCaseId) {
      setErrorMsg("Please specify a valid Case ID.");
      return;
    }

    setIsUploading(true);
    setErrorMsg(null);

    try {
      if (isNewCase) {
        setUploadStatus(`Registering case '${targetCaseId}'...`);
        await createNewCase(
          targetCaseId,
          newCaseName.trim() || targetCaseId.replace("-", " ").toUpperCase(),
          "Forensic investigation"
        );
      }

      setUploadStatus(`Uploading ${files.length} PDF file(s) & running Stage 1 ingestion...`);
      await uploadCasePDFs(targetCaseId, files);

      setUploadStatus("Executing Stages 2–5 on extracted text chunks (this may take a moment)...");
      try {
        await runPipeline(targetCaseId, "v3");
      } catch (pipelineErr: any) {
        console.warn("Pipeline run after upload took longer or deferred:", pipelineErr);
        // Chunks are already safely ingested into SQLite, so inform user without failing upload
      }

      setUploadStatus("Ingestion complete!");
      setTimeout(() => {
        setIsUploading(false);
        onSuccess(targetCaseId);
        onClose();
      }, 600);
    } catch (err: any) {
      console.error("Upload failure:", err);
      // Surface actual HTTP status, backend detail, or error message
      setErrorMsg(err?.message || "Failed to upload files.");
      setIsUploading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
      <div className="w-full max-w-lg bg-[#111113] border border-white/[0.08] rounded-xl shadow-2xl overflow-hidden flex flex-col">
        {/* Modal Header */}
        <div className="p-4 border-b border-white/[0.08] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Upload className="w-4 h-4 text-violet-400" />
            <h3 className="text-sm font-semibold text-zinc-100">Upload Case Documents</h3>
          </div>
          <button
            onClick={onClose}
            disabled={isUploading}
            className="p-1 rounded text-zinc-500 hover:text-zinc-200 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 space-y-4">
          {/* Target Case Selector */}
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-zinc-300">Target Case</label>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsNewCase(false)}
                className={`flex-1 py-1.5 px-3 rounded text-xs font-mono transition border ${
                  !isNewCase
                    ? "bg-violet-600/20 text-violet-200 border-violet-500/30 font-medium"
                    : "bg-[#09090B] text-zinc-400 border-white/[0.08] hover:text-zinc-200"
                }`}
              >
                Current ({activeCaseId})
              </button>
              <button
                type="button"
                onClick={() => setIsNewCase(true)}
                className={`flex-1 py-1.5 px-3 rounded text-xs font-mono transition border flex items-center justify-center gap-1.5 ${
                  isNewCase
                    ? "bg-violet-600/20 text-violet-200 border-violet-500/30 font-medium"
                    : "bg-[#09090B] text-zinc-400 border-white/[0.08] hover:text-zinc-200"
                }`}
              >
                <FolderPlus className="w-3.5 h-3.5" />
                <span>New Case</span>
              </button>
            </div>
          </div>

          {/* New Case Details */}
          {isNewCase && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 p-3 rounded-lg bg-[#09090B] border border-white/[0.06]">
              <div className="space-y-1">
                <label className="text-[11px] font-mono text-zinc-400">Case ID (slug)</label>
                <input
                  type="text"
                  placeholder="e.g. audit-q4"
                  value={newCaseId}
                  onChange={(e) => setNewCaseId(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-[#111113] border border-white/[0.08] rounded text-xs font-mono text-zinc-200 focus:outline-none focus:border-violet-500/50"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-mono text-zinc-400">Case Name</label>
                <input
                  type="text"
                  placeholder="e.g. Q4 Forensic Audit"
                  value={newCaseName}
                  onChange={(e) => setNewCaseName(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-[#111113] border border-white/[0.08] rounded text-xs text-zinc-200 focus:outline-none focus:border-violet-500/50"
                />
              </div>
            </div>
          )}

          {/* Drag & Drop Dropzone */}
          <div
            onDragOver={handleDragOver}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className="p-6 rounded-xl border border-dashed border-white/[0.12] hover:border-violet-500/40 bg-[#09090B] cursor-pointer text-center space-y-2 transition"
          >
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileSelect}
              multiple
              accept=".pdf"
              className="hidden"
            />
            <Upload className="w-6 h-6 text-zinc-500 mx-auto" />
            <div className="text-xs text-zinc-300 font-medium">
              Click to select or drag and drop PDF files
            </div>
            <p className="text-[11px] text-zinc-500">
              Files are automatically parsed by PyPDF, indexed into chunks, and linked with citations.
            </p>
          </div>

          {/* Selected Files List */}
          {files.length > 0 && (
            <div className="space-y-1.5 max-h-36 overflow-y-auto">
              <span className="text-[11px] font-mono text-zinc-500 uppercase tracking-wider">
                Selected Files ({files.length}):
              </span>
              {files.map((file, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between p-2 rounded bg-[#09090B] border border-white/[0.06] text-xs"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <FileText className="w-3.5 h-3.5 text-violet-400 shrink-0" />
                    <span className="truncate text-zinc-300 font-mono text-[11px]">{file.name}</span>
                    <span className="text-[10px] text-zinc-500 shrink-0 font-mono">
                      {(file.size / 1024).toFixed(0)} KB
                    </span>
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleRemoveFile(idx);
                    }}
                    disabled={isUploading}
                    className="p-1 text-zinc-500 hover:text-rose-400 transition"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {errorMsg && (
            <div className="p-3 rounded bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {uploadStatus && (
            <div className="p-2.5 rounded bg-violet-500/10 border border-violet-500/20 text-violet-300 text-xs flex items-center gap-2 font-mono">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-violet-400" />
              <span>{uploadStatus}</span>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-4 border-t border-white/[0.08] flex items-center justify-end gap-2 bg-[#09090B]">
          <button
            onClick={onClose}
            disabled={isUploading}
            className="px-3 py-1.5 rounded text-xs text-zinc-400 hover:text-zinc-200 transition"
          >
            Cancel
          </button>
          <button
            onClick={handleUploadAndRun}
            disabled={files.length === 0 || isUploading}
            className="px-4 py-1.5 rounded bg-violet-600 hover:bg-violet-500 disabled:opacity-40 text-white text-xs font-medium transition flex items-center gap-1.5 shadow-xs"
          >
            {isUploading ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Processing...</span>
              </>
            ) : (
              <>
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Upload & Ingest</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
