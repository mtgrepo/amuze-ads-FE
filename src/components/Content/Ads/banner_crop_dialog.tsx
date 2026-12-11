import * as React from "react";
import Cropper, { type Area } from "react-easy-crop";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { BANNER_MAX_WIDTH, BANNER_MIN_HEIGHT, BANNER_MIN_WIDTH, BANNER_RATIO } from "./banner_size";

/** Keep PNG and WebP (they may be transparent); everything else becomes JPEG. */
function outputType(file: File): { type: string; ext: string } {
    if (file.type === "image/png") return { type: "image/png", ext: "png" };
    if (file.type === "image/webp") return { type: "image/webp", ext: "webp" };
    return { type: "image/jpeg", ext: "jpg" };
}

function loadImage(src: string): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () => reject(new Error("This image couldn't be read"));
        img.src = src;
    });
}

/** Draws the chosen area at exactly 5:1, scaled down to at most BANNER_MAX_WIDTH wide. */
async function cropToBanner(file: File, src: string, area: Area): Promise<File> {
    const img = await loadImage(src);
    // A multiple of 5, so width ÷ height is exactly 5.
    const width = Math.floor(Math.min(BANNER_MAX_WIDTH, area.width) / BANNER_RATIO) * BANNER_RATIO;
    const height = width / BANNER_RATIO;
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Your browser couldn't crop this image");
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, area.x, area.y, area.width, area.height, 0, 0, width, height);
    const { type, ext } = outputType(file);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, 0.92));
    if (!blob) throw new Error("Your browser couldn't crop this image");
    const base = file.name.replace(/\.[^.]+$/, "") || "banner";
    return new File([blob], `${base}-banner.${ext}`, { type });
}

interface Props {
    /** The picked image; the dialog is open while this is set. */
    file: File | null;
    onCancel: () => void;
    onDone: (cropped: File) => void;
}

/** Banners are 5:1: the advertiser picks which part of their image to keep, and we upload only that. */
export function BannerCropDialog({ file, onCancel, onDone }: Props) {
    const src = React.useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);
    React.useEffect(() => () => { if (src) URL.revokeObjectURL(src); }, [src]);

    const [crop, setCrop] = React.useState({ x: 0, y: 0 });
    const [zoom, setZoom] = React.useState(1);
    const [area, setArea] = React.useState<Area | null>(null);
    const [natural, setNatural] = React.useState<{ width: number; height: number } | null>(null);
    const [error, setError] = React.useState<string | null>(null);
    const [busy, setBusy] = React.useState(false);

    // Start fresh for each new file.
    React.useEffect(() => {
        setCrop({ x: 0, y: 0 });
        setZoom(1);
        setArea(null);
        setNatural(null);
        setError(null);
    }, [file]);

    // The widest 5:1 area this image has; if even that is too small, no crop can work.
    const tooSmall = natural ? Math.min(natural.width, natural.height * BANNER_RATIO) < BANNER_MIN_WIDTH : false;
    const areaTooSmall = !tooSmall && area ? Math.round(area.width) < BANNER_MIN_WIDTH : false;

    const apply = async () => {
        if (!file || !src || !area) return;
        setBusy(true);
        setError(null);
        try {
            onDone(await cropToBanner(file, src, area));
        } catch (e) {
            setError(e instanceof Error ? e.message : "This image couldn't be cropped");
        } finally {
            setBusy(false);
        }
    };

    return (
        <Dialog open={!!file} onOpenChange={(open) => { if (!open && !busy) onCancel(); }}>
            <DialogContent className="sm:max-w-[640px]">
                <DialogHeader>
                    <DialogTitle>Crop your banner</DialogTitle>
                    <DialogDescription>
                        Banners are 5:1. Drag to choose the part people see, and zoom to fit. At least {BANNER_MIN_WIDTH} × {BANNER_MIN_HEIGHT} px.
                    </DialogDescription>
                </DialogHeader>

                <div className="relative h-[260px] w-full overflow-hidden rounded-xl bg-black">
                    {src && (
                        <Cropper
                            image={src}
                            crop={crop}
                            zoom={zoom}
                            minZoom={1}
                            maxZoom={4}
                            aspect={BANNER_RATIO}
                            onCropChange={setCrop}
                            onZoomChange={setZoom}
                            onCropComplete={(_, pixels) => setArea(pixels)}
                            onMediaLoaded={(m) => setNatural({ width: m.naturalWidth, height: m.naturalHeight })}
                        />
                    )}
                </div>

                <label className="flex items-center gap-3 text-sm">
                    <span className="w-12 text-muted-foreground">Zoom</span>
                    <input
                        type="range"
                        min={1}
                        max={4}
                        step={0.01}
                        value={zoom}
                        onChange={(e) => setZoom(Number(e.target.value))}
                        className="flex-1 accent-primary"
                        aria-label="Zoom"
                    />
                </label>

                <p className="text-xs text-muted-foreground" aria-live="polite">
                    {tooSmall && natural
                        ? <span className="text-destructive">This image is {natural.width} × {natural.height} px, too small for a {BANNER_MIN_WIDTH} × {BANNER_MIN_HEIGHT} px banner. Choose a larger image.</span>
                        : areaTooSmall && area
                            ? <span className="text-destructive">The selected area is {Math.round(area.width)} px wide. Zoom out to at least {BANNER_MIN_WIDTH} px.</span>
                            : area
                                ? <>Banner will be {Math.floor(Math.min(BANNER_MAX_WIDTH, area.width) / BANNER_RATIO) * BANNER_RATIO} × {Math.floor(Math.min(BANNER_MAX_WIDTH, area.width) / BANNER_RATIO)} px.</>
                                : " "}
                </p>
                {error && <p className="text-sm text-destructive">{error}</p>}

                <DialogFooter>
                    <Button type="button" variant="outline" onClick={onCancel} disabled={busy}>Cancel</Button>
                    <Button type="button" onClick={apply} disabled={!area || tooSmall || areaTooSmall || busy}>
                        {busy ? "Cropping…" : "Use this crop"}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
