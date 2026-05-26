import { useEffect, useState } from "react";
import { Image, FileText, Archive, FileSpreadsheet, FileType2 } from "lucide-react";
import { chatService } from "@/services/chatService";
import type { Conversation, MediaItem } from "@/types/chat";
import { Button } from "../ui/button";
import ImageLightbox from "./ImageLightbox";

interface MediaFilesSectionProps {
  chat: Conversation;
}

type Tab = "media" | "files";

const formatFileSize = (bytes: number) => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

const FileIcon = ({ mimeType }: { mimeType: string }) => {
  if (mimeType.includes("zip") || mimeType.includes("rar") || mimeType.includes("7z")) {
    return <Archive className="size-5 text-yellow-500" />;
  }
  if (mimeType.includes("spreadsheet") || mimeType.includes("excel") || mimeType.includes("csv")) {
    return <FileSpreadsheet className="size-5 text-green-500" />;
  }
  if (mimeType.includes("presentation") || mimeType.includes("powerpoint")) {
    return <FileType2 className="size-5 text-orange-500" />;
  }
  return <FileText className="size-5 text-blue-400" />;
};

const groupByMonth = (items: MediaItem[]) => {
  const groups: Record<string, MediaItem[]> = {};
  items.forEach((item) => {
    const d = new Date(item.createdAt);
    const key = d.toLocaleDateString("en-US", { month: "long", year: "numeric" });
    if (!groups[key]) groups[key] = [];
    groups[key].push(item);
  });
  return groups;
};

const MediaFilesSection = ({ chat }: MediaFilesSectionProps) => {
  const [tab, setTab] = useState<Tab>("media");
  const [media, setMedia] = useState<MediaItem[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [lightbox, setLightbox] = useState<{ url: string; name: string } | null>(null);

  const fetchMedia = async (cursor?: string) => {
    setLoading(true);
    try {
      const res = await chatService.getMedia(chat._id, tab, 20, cursor);
      setMedia((prev) => (cursor ? [...prev, ...res.media] : res.media));
      setNextCursor(res.nextCursor);
    } catch (error) {
      console.error("Error fetching media", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setMedia([]);
    setNextCursor(null);
    fetchMedia();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chat._id, tab]);

  const grouped = tab === "media" ? groupByMonth(media) : null;

  return (
    <div className="space-y-3">
      <div className="flex gap-1 rounded-lg bg-muted/40 p-1">
        <TabButton
          active={tab === "media"}
          onClick={() => setTab("media")}
          icon={<Image size={14} />}
          label="Media"
        />
        <TabButton
          active={tab === "files"}
          onClick={() => setTab("files")}
          icon={<FileText size={14} />}
          label="Files"
        />
      </div>

      {loading && media.length === 0 ? (
        <div className="py-4 text-center text-xs text-muted-foreground">Loading...</div>
      ) : media.length === 0 ? (
        <div className="py-4 text-center text-xs text-muted-foreground">
          No {tab === "media" ? "media" : "files"} shared yet
        </div>
      ) : tab === "media" && grouped ? (
        <div className="space-y-3">
          {Object.entries(grouped).map(([month, items]) => (
            <div key={month}>
              <p className="text-xs font-medium text-muted-foreground mb-1.5 px-0.5">{month}</p>
              <div className="grid grid-cols-3 gap-1">
                {items.map((item) => {
                  const url = item.imgUrl ?? item.attachment?.url;
                  if (!url) return null;
                  const isVideo = item.attachment?.mimeType?.startsWith("video/");
                  return (
                    <button
                      key={item._id}
                      onClick={() => setLightbox({ url, name: item.attachment?.name ?? "media" })}
                      className="aspect-square rounded-md overflow-hidden hover:opacity-80 transition-opacity relative"
                    >
                      {isVideo ? (
                        <video src={url} className="w-full h-full object-cover" />
                      ) : (
                        <img src={url} alt="" className="w-full h-full object-cover" loading="lazy" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="space-y-1">
          {media.map((item) => {
            const att = item.attachment;
            if (!att) return null;
            return (
              <a
                key={item._id}
                href={att.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3 rounded-lg px-3 py-2 hover:bg-muted/60 transition-colors"
              >
                <div className="shrink-0 size-9 flex items-center justify-center rounded-lg bg-muted/60">
                  <FileIcon mimeType={att.mimeType} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-medium truncate" title={att.name}>{att.name}</p>
                  <p className="text-[11px] text-muted-foreground">{formatFileSize(att.size)}</p>
                </div>
              </a>
            );
          })}
        </div>
      )}

      {nextCursor && (
        <Button
          variant="ghost"
          size="sm"
          className="w-full text-xs"
          onClick={() => fetchMedia(nextCursor)}
          disabled={loading}
        >
          {loading ? "Loading..." : "Load more"}
        </Button>
      )}

      {lightbox && (
        <ImageLightbox
          url={lightbox.url}
          name={lightbox.name}
          onClose={() => setLightbox(null)}
        />
      )}
    </div>
  );
};

const TabButton = ({
  active,
  onClick,
  icon,
  label,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
}) => (
  <button
    onClick={onClick}
    className={`flex items-center gap-1.5 flex-1 justify-center rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${active ? "bg-background shadow-sm text-foreground" : "text-muted-foreground hover:text-foreground"
      }`}
  >
    {icon}
    {label}
  </button>
);

export default MediaFilesSection;
