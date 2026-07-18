import { useEffect } from "react";
import { X, Download } from "lucide-react";
import { Button } from "../ui/button";

interface ImageLightboxProps {
  url: string;
  name?: string;
  onClose: () => void;
}

const ImageLightbox = ({ url, name, onClose }: ImageLightboxProps) => {
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="relative max-w-[90vw] max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <img
          src={url}
          alt={name ?? "image"}
          className="max-w-full max-h-[90vh] rounded-lg object-contain shadow-2xl"
        />

        <div className="absolute top-2 right-2 flex gap-1">
          <Button
            asChild
            size="icon"
            variant="secondary"
            className="size-8 bg-black/50 hover:bg-black/70 border-0 text-white"
          >
            <a href={url} download={name} target="_blank" rel="noopener noreferrer">
              <Download className="size-4" />
            </a>
          </Button>
          <Button
            size="icon"
            variant="secondary"
            className="size-8 bg-black/50 hover:bg-black/70 border-0 text-white"
            onClick={onClose}
          >
            <X className="size-4" />
          </Button>
        </div>
      </div>
    </div>
  );
};

export default ImageLightbox;
