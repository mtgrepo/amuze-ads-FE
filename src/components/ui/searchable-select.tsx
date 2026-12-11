import * as React from "react";
import { CheckIcon, ChevronDownIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";

export interface SearchableOption {
    value: string;
    /** What the row (and the trigger, once picked) shows. */
    label: React.ReactNode;
    /** The text typing matches against. */
    searchText: string;
}

const ALL_VALUE = "__all__";

/** Plain "contains" on the option's name, not cmdk's fuzzy match over its id. */
function matchKeywords(_value: string, search: string, keywords?: string[]): number {
    const q = search.trim().toLowerCase();
    if (!q) return 1;
    return (keywords ?? []).some((k) => k.toLowerCase().includes(q)) ? 1 : 0;
}

/**
 * A dropdown you can type into to narrow the list (Select2-style).
 * `allLabel` adds a first "All …" row that clears the choice (value undefined).
 */
export function SearchableSelect({ options, value, onChange, allLabel, placeholder = "Select", searchPlaceholder = "Search", emptyText = "Nothing found", className, contentClassName, "aria-label": ariaLabel }: {
    options: SearchableOption[];
    value?: string;
    onChange: (value: string | undefined) => void;
    allLabel?: string;
    placeholder?: string;
    searchPlaceholder?: string;
    emptyText?: string;
    className?: string;
    contentClassName?: string;
    "aria-label"?: string;
}) {
    const [open, setOpen] = React.useState(false);
    const selected = value ? options.find((o) => o.value === value) : undefined;
    const pick = (v: string | undefined) => { onChange(v); setOpen(false); };

    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
                <button
                    type="button"
                    role="combobox"
                    aria-expanded={open}
                    aria-label={ariaLabel}
                    className={cn(
                        "border-input focus-visible:border-ring focus-visible:ring-ring/50 dark:bg-input/30 dark:hover:bg-input/50 flex h-9 w-fit items-center justify-between gap-2 rounded-md border bg-transparent px-3 py-2 text-sm whitespace-nowrap shadow-xs outline-none transition-[color,box-shadow] focus-visible:ring-[3px]",
                        className,
                    )}
                >
                    <span className={cn("truncate", !selected && !allLabel && "text-muted-foreground")}>
                        {selected?.label ?? allLabel ?? placeholder}
                    </span>
                    <ChevronDownIcon className="size-4 shrink-0 opacity-50" />
                </button>
            </PopoverTrigger>
            <PopoverContent align="start" className={cn("w-72 p-0", contentClassName)}>
                <Command filter={matchKeywords}>
                    <CommandInput placeholder={searchPlaceholder} />
                    <CommandList>
                        <CommandEmpty>{emptyText}</CommandEmpty>
                        <CommandGroup>
                            {allLabel && (
                                <CommandItem value={ALL_VALUE} keywords={[allLabel]} onSelect={() => pick(undefined)}>
                                    <span className="flex-1 truncate">{allLabel}</span>
                                    {!value && <CheckIcon className="size-4" />}
                                </CommandItem>
                            )}
                            {options.map((o) => (
                                // value is the id, so two options with the same name stay distinct; typing matches keywords only.
                                <CommandItem key={o.value} value={o.value} keywords={[o.searchText]} onSelect={() => pick(o.value)}>
                                    <span className="flex-1 truncate">{o.label}</span>
                                    {o.value === value && <CheckIcon className="size-4" />}
                                </CommandItem>
                            ))}
                        </CommandGroup>
                    </CommandList>
                </Command>
            </PopoverContent>
        </Popover>
    );
}
