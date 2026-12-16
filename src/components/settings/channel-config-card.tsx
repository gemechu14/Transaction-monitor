"use client";

import { useRef, useState, type FormEvent } from "react";
import {
  CalendarClock,
  Loader2,
  Pencil,
  Plus,
  Search,
  Trash2,
} from "lucide-react";

import { DialogIcon, FIELD_LABEL } from "@/components/settings/user-management-card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import {
  CHANNEL_TYPES,
  CHANNEL_TYPE_HINTS,
  CHANNEL_TYPE_LABELS,
  MONTH_NAMES,
  channelType,
  formatActiveMonths,
} from "@/config/channel-types";
import {
  WSO2_CHANNEL_SOURCES,
  WSO2_SOURCE_DESCRIPTIONS,
  WSO2_SOURCE_INITIALS,
  WSO2_SOURCE_LABELS,
  isPlaceholderSource,
  type Wso2ChannelSource,
} from "@/config/wso2-sources";
import { APP_KINDS, APP_KIND_LABELS, MAX_BUSINESS_OWNER, type AppKind } from "@/config/app-kinds";
import { useChannelInfo, useUpdateChannelInfo } from "@/hooks";
import { AuthApiError } from "@/lib/api/auth-client";
import {
  MAX_OWNERS,
  MAX_OWNER_EMAIL,
  MAX_OWNER_NAME,
  namedOwners,
  ownerLabel,
} from "@/lib/channel-owners";
import { cn } from "@/lib/utils";
import { MAX_CHANNEL_DESCRIPTION, validateChannelInfo } from "@/lib/validation/settings";
import type { ChannelInfo, ChannelOwner, ChannelType } from "@/types/channels";

type TypeFilter = "all" | ChannelType;

/** "none" stands for an app kind that isn't set yet. */
const APP_KIND_ITEMS: Record<AppKind | "none", string> = { none: "Not set", ...APP_KIND_LABELS };

const TYPE_FILTER_ITEMS: Record<TypeFilter, string> = {
  all: "All types",
  ...Object.fromEntries(CHANNEL_TYPES.map((s) => [s, CHANNEL_TYPE_LABELS[s]])),
} as Record<TypeFilter, string>;

/** Matches the backend's limit. */
const MAX_DESCRIPTION = MAX_CHANNEL_DESCRIPTION;

/** An owner row in the edit dialog; `id` is local only. */
interface OwnerRow {
  id: number;
  name: string;
  email: string;
}

// Each row gets a unique id so React keeps focus and input in the right row when one above is removed.
let ownerRowSeq = 0;
function newOwnerRow(owner?: ChannelOwner): OwnerRow {
  return {
    id: ownerRowSeq++,
    name: owner?.name ?? "",
    email: owner?.email ?? "",
  };
}

function EditChannelDialog({
  source,
  info,
  open,
  onOpenChange,
}: {
  source: Wso2ChannelSource;
  info: ChannelInfo | undefined;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  // Starts from the saved values; the row remounts this dialog on every open (see `openCount`).
  const [description, setDescription] = useState(info?.description ?? "");
  const [owners, setOwners] = useState<OwnerRow[]>(() => {
    const saved = namedOwners(info?.owners);
    // One empty row to type into when there are no owners yet.
    return saved.length ? saved.map(newOwnerRow) : [newOwnerRow()];
  });
  const [type, setType] = useState<ChannelType>(channelType(info));
  const [months, setMonths] = useState<number[]>(info?.activeMonths ?? []);
  const [appKind, setAppKind] = useState<AppKind | "none">(info?.appKind ?? "none");
  const [businessOwner, setBusinessOwner] = useState(info?.businessOwner ?? "");
  const [error, setError] = useState<string | null>(null);
  /** Row ids whose email is invalid or repeated, outlined in red. */
  const [badEmails, setBadEmails] = useState<Set<number>>(new Set());
  const caretPlaced = useRef(false);
  const updateMutation = useUpdateChannelInfo();
  const label = WSO2_SOURCE_LABELS[source];

  const updateOwner = (id: number, field: "name" | "email", value: string) => {
    setOwners((rows) =>
      rows.map((r) => (r.id === id ? { ...r, [field]: value } : r)),
    );
    if (field === "email" && badEmails.has(id)) {
      setBadEmails((ids) => new Set([...ids].filter((x) => x !== id)));
    }
  };

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();

    // Same rules as the backend (zod), so most mistakes are caught before the round trip.
    const check = validateChannelInfo({ description, owners, type: type ?? "", months });
    setBadEmails(new Set(check.success ? [] : check.badOwnerIds));
    if (!check.success) {
      setError(check.message);
      return;
    }
    setError(null);
    try {
      await updateMutation.mutateAsync({
        source,
        payload: {
          description: description.trim(),
          // The whole list, in display order; the backend drops rows with neither field.
          owners: owners.map((row) => ({
            name: row.name.trim() || null,
            email: row.email.trim() || null,
          })),
          channelType: type,
          // Months only mean something for a seasonal channel; clear them otherwise.
          activeMonths:
            type === "seasonal" ? [...months].sort((a, b) => a - b) : null,
          appKind: appKind === "none" ? null : appKind,
          businessOwner: businessOwner.trim() || null,
        },
      });
      onOpenChange(false);
    } catch (err) {
      setError(
        err instanceof AuthApiError
          ? err.message
          : "Something went wrong. Please try again.",
      );
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[500px] rounded-2xl ring-border">
        <DialogHeader className="flex-row items-start gap-3 p-6 pb-0">
          <DialogIcon>
            <Pencil className="size-4" />
          </DialogIcon>
          <div className="space-y-1">
            <DialogTitle className="text-base font-semibold">
              Edit {label}
            </DialogTitle>
            <DialogDescription className="text-[13px]">
              Set the channel&apos;s type, owners and consumer app details. The
              description shows when people hover over this channel on the dashboard.
            </DialogDescription>
          </div>
        </DialogHeader>

        <form
          onSubmit={handleSubmit}
          className="flex max-h-[calc(100dvh-160px)] flex-col gap-5 overflow-y-auto px-6"
          noValidate
        >
          <div className="space-y-1.5">
            <Label htmlFor={`channel-type-${source}`} className={FIELD_LABEL}>
              Type
            </Label>
            <Select
              items={CHANNEL_TYPE_LABELS}
              value={type}
              onValueChange={(value) => {
                setType(value as ChannelType);
                setError(null);
              }}
            >
              <SelectTrigger id={`channel-type-${source}`} className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {CHANNEL_TYPES.map((t) => (
                  <SelectItem key={t} value={t}>
                    {CHANNEL_TYPE_LABELS[t]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">
              {CHANNEL_TYPE_HINTS[type]}
            </p>
          </div>

          {type === "seasonal" && (
            <fieldset className="space-y-1.5">
              <div className="flex items-baseline justify-between gap-2">
                <legend className={cn(FIELD_LABEL, "font-medium")}>Active months</legend>
                <span className="text-xs text-muted-foreground">
                  {formatActiveMonths(months) || "None selected"}
                </span>
              </div>
              <ToggleGroup
                multiple
                variant="outline"
                aria-label="Active months"
                value={months.map(String)}
                onValueChange={(value) => {
                  setMonths(value.map(Number));
                  setError(null);
                }}
                className="grid grid-cols-6 gap-1.5 max-[420px]:grid-cols-4"
              >
                {MONTH_NAMES.map((name, i) => (
                  <ToggleGroupItem
                    key={name}
                    value={String(i + 1)}
                    className="w-full aria-pressed:border-primary aria-pressed:bg-primary-soft aria-pressed:text-primary-strong"
                  >
                    {name}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
            </fieldset>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor={`channel-app-kind-${source}`} className={FIELD_LABEL}>
                Consumer app
              </Label>
              <Select
                items={APP_KIND_ITEMS}
                value={appKind}
                onValueChange={(value) => setAppKind(value as AppKind | "none")}
              >
                <SelectTrigger id={`channel-app-kind-${source}`} className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {(["none", ...APP_KINDS] as const).map((k) => (
                    <SelectItem key={k} value={k}>
                      {APP_KIND_ITEMS[k]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor={`channel-business-owner-${source}`} className={FIELD_LABEL}>
                Business owner
              </Label>
              <Input
                id={`channel-business-owner-${source}`}
                value={businessOwner}
                maxLength={MAX_BUSINESS_OWNER}
                placeholder="e.g. Digital Channels"
                onChange={(event) => setBusinessOwner(event.target.value)}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-baseline justify-between gap-2">
              <Label htmlFor={`channel-description-${source}`} className={FIELD_LABEL}>
                Description
              </Label>
              <span className="text-xs text-muted-foreground tabular-nums">
                {description.length}/{MAX_DESCRIPTION}
              </span>
            </div>
            <Textarea
              id={`channel-description-${source}`}
              rows={3}
              maxLength={MAX_DESCRIPTION}
              placeholder={WSO2_SOURCE_DESCRIPTIONS[source]}
              className="resize-none"
              // The dialog focuses this on open: put the cursor after the text, ready to add to it.
              onFocus={(event) => {
                if (caretPlaced.current) return;
                caretPlaced.current = true;
                const end = event.currentTarget.value.length;
                event.currentTarget.setSelectionRange(end, end);
              }}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
            />
            <p className="text-xs text-muted-foreground">
              Leave empty to use the default shown above.
            </p>
          </div>

          <fieldset className="space-y-2">
            <div className="flex items-baseline justify-between gap-2">
              <legend className={cn(FIELD_LABEL, "font-medium")}>Owners</legend>
              <span className="text-xs text-muted-foreground tabular-nums">
                {owners.length}/{MAX_OWNERS}
              </span>
            </div>
            {owners.length === 0 && (
              <p className="rounded-[10px] bg-muted px-3 py-2.5 text-[13px] text-muted-foreground">
                No owners. Saving now clears them.
              </p>
            )}
            {owners.map((row, index) => {
              const bad = badEmails.has(row.id);
              return (
                <div key={row.id} className="flex items-start gap-2">
                  <div className="grid min-w-0 flex-1 grid-cols-2 gap-2 max-[480px]:grid-cols-1">
                    <Input
                      aria-label={`Owner ${index + 1} name`}
                      autoComplete="off"
                      maxLength={MAX_OWNER_NAME}
                      placeholder="Full name"
                      value={row.name}
                      onChange={(event) =>
                        updateOwner(row.id, "name", event.target.value)
                      }
                    />
                    <Input
                      aria-label={`Owner ${index + 1} email`}
                      type="email"
                      autoComplete="off"
                      maxLength={MAX_OWNER_EMAIL}
                      placeholder="name@coopbankoromiasc.com"
                      aria-invalid={bad}
                      value={row.email}
                      onChange={(event) =>
                        updateOwner(row.id, "email", event.target.value)
                      }
                    />
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Remove owner ${index + 1}`}
                    title="Remove owner"
                    onClick={() => {
                      setOwners((rows) => rows.filter((r) => r.id !== row.id));
                      setBadEmails(
                        (ids) => new Set([...ids].filter((x) => x !== row.id)),
                      );
                    }}
                    className="text-muted-foreground hover:bg-bad-soft hover:text-bad"
                  >
                    <Trash2 />
                  </Button>
                </div>
              );
            })}
            <Button
              variant="outline"
              disabled={owners.length >= MAX_OWNERS}
              onClick={() => setOwners((rows) => [...rows, newOwnerRow()])}
              className="w-full border-dashed"
            >
              <Plus data-icon="inline-start" />
              {owners.length >= MAX_OWNERS
                ? `Up to ${MAX_OWNERS} owners`
                : "Add owner"}
            </Button>
          </fieldset>
          {error && (
            <p role="alert" className="-mt-2 text-[13px] font-medium text-bad">
              {error}
            </p>
          )}

          <DialogFooter className="-mx-6 mt-1 border-t border-line-soft px-6 pt-4 pb-5 flex-row justify-end max-[620px]:[&>*]:flex-1">
            <DialogClose render={<Button variant="outline" />}>Cancel</DialogClose>
            <Button type="submit" disabled={updateMutation.isPending}>
              {updateMutation.isPending && (
                <Loader2 data-icon="inline-start" className="animate-spin" />
              )}
              Save
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/** Continuous payments is the quiet default; nightly, monthly, yearly and seasonal channels are highlighted. */
function TypePill({
  info,
  className,
}: {
  info: ChannelInfo | undefined;
  className?: string;
}) {
  const type = channelType(info);
  const months =
    type === "seasonal" ? formatActiveMonths(info?.activeMonths) : "";
  return (
    <div className={className}>
      <Badge
        variant={type === "normal" ? "outline" : "info"}
        className={type === "normal" ? "text-muted-foreground" : undefined}
      >
        {CHANNEL_TYPE_LABELS[type]}
      </Badge>
      {months && (
        <p className="mt-0.5 text-[11px] text-muted-foreground">{months}</p>
      )}
    </div>
  );
}

/** One owner: the name (or the email when there is none), linked to their email when they have one. */
function OwnerName({ owner }: { owner: ChannelOwner }) {
  return owner.email ? (
    <a
      href={`mailto:${owner.email}`}
      title={owner.email}
      className="hover:text-primary-strong hover:underline"
    >
      {ownerLabel(owner)}
    </a>
  ) : (
    <span>{ownerLabel(owner)}</span>
  );
}

/**
 * The first two owners, then a "+N" that opens the full list (on hover or click) with each
 * email as a mailto link. `stacked` puts each owner on its own line (the table column);
 * otherwise they run inline, "Abebe Kebede, Hana T. +1" (the phone layout).
 */
function OwnerList({
  owners,
  className,
  shown = 2,
  stacked = false,
}: {
  owners: ChannelOwner[];
  className?: string;
  shown?: number;
  stacked?: boolean;
}) {
  const visible = owners.slice(0, shown);
  const more = owners.length > shown && (
    <AllOwners owners={owners} rest={owners.length - shown} />
  );

  if (stacked) {
    return (
      <ul className={cn("min-w-0 space-y-0.5", className)}>
        {visible.map((owner, i) => (
          <li
            key={`${ownerLabel(owner)}-${i}`}
            className="flex min-w-0 items-center"
          >
            <span className="min-w-0 truncate">
              <OwnerName owner={owner} />
            </span>
            {/* The "+N" sits at the end of the last line, so two lines are the most a row grows. */}
            {i === visible.length - 1 && more}
          </li>
        ))}
      </ul>
    );
  }

  return (
    <p className={cn("min-w-0", className)}>
      {visible.map((owner, i) => (
        <span key={`${ownerLabel(owner)}-${i}`}>
          {i > 0 && ", "}
          <OwnerName owner={owner} />
        </span>
      ))}
      {more}
    </p>
  );
}

/** "+N" badge; hover or click lists every owner with their email. */
function AllOwners({ owners, rest }: { owners: ChannelOwner[]; rest: number }) {
  return (
    <Popover>
      <PopoverTrigger
        openOnHover
        delay={150}
        closeDelay={200}
        aria-label={`Show all ${owners.length} owners`}
        className="ml-1.5 shrink-0 rounded-full bg-muted px-1.5 py-px text-[11px] font-semibold text-foreground-2 hover:bg-primary-soft hover:text-primary-strong focus-visible:outline-2 focus-visible:outline-primary"
      >
        +{rest}
      </PopoverTrigger>
      <PopoverContent
        align="start"
        className="w-72 max-w-[calc(100vw-32px)] p-0"
      >
        <p className="border-b border-line-soft px-3 py-2 text-xs font-semibold text-foreground">
          {owners.length} owners
        </p>
        <ul className="max-h-72 divide-y divide-line-soft overflow-y-auto">
          {owners.map((owner, i) => (
            <li key={`${ownerLabel(owner)}-${i}`} className="px-3 py-2">
              <p className="truncate text-[13px] font-medium text-foreground">
                {owner.name || "—"}
              </p>
              {owner.email && (
                <a
                  href={`mailto:${owner.email}`}
                  className="block truncate text-xs text-muted-foreground hover:text-primary-strong hover:underline"
                >
                  {owner.email}
                </a>
              )}
            </li>
          ))}
        </ul>
      </PopoverContent>
    </Popover>
  );
}

function ChannelRow({
  source,
  info,
}: {
  source: Wso2ChannelSource;
  info: ChannelInfo | undefined;
}) {
  const [editing, setEditing] = useState(false);
  // Bumped on each open so the dialog remounts with the latest saved values.
  const [openCount, setOpenCount] = useState(0);
  const label = WSO2_SOURCE_LABELS[source];
  const custom = info?.description;
  const owners = namedOwners(info?.owners);

  return (
    <TableRow className="h-16">
      <TableCell className="py-2.5 pr-4 pl-6 whitespace-normal max-[640px]:pl-[18px]">
        <div className="flex items-center gap-3 max-[640px]:items-start">
          <span
            className="flex size-[38px] shrink-0 items-center justify-center rounded-full bg-primary-soft text-[12px] font-bold text-primary-strong"
            aria-hidden
          >
            {WSO2_SOURCE_INITIALS[source]}
          </span>
          <div className="min-w-0">
            <p className="flex items-center gap-2 text-sm font-semibold text-foreground">
              <span className="truncate">{label}</span>
              {isPlaceholderSource(source) && (
                <Badge variant="outline" className="text-muted-foreground">
                  Not reported yet
                </Badge>
              )}
            </p>
            {/* Type, description and owner, shown here when their columns are hidden. */}
            <TypePill info={info} className="mt-1 hidden max-[640px]:block" />
            <p className="mt-0.5 hidden text-[13px] text-muted-foreground max-[640px]:line-clamp-2">
              {custom || WSO2_SOURCE_DESCRIPTIONS[source]}
            </p>
            {owners.length > 0 && (
              <div className="mt-0.5 hidden text-xs text-foreground-2 max-[640px]:flex max-[640px]:gap-1">
                <span className="shrink-0">
                  {owners.length === 1 ? "Owner:" : "Owners:"}
                </span>
                <OwnerList owners={owners} />
              </div>
            )}
          </div>
        </div>
      </TableCell>
      <TableCell className="px-4 max-[640px]:hidden">
        <TypePill info={info} />
      </TableCell>
      <TableCell className="px-4 whitespace-normal max-[640px]:hidden">
        <p
          className={cn(
            "line-clamp-2 text-[13px]",
            custom ? "text-foreground" : "text-muted-foreground",
          )}
        >
          {custom || WSO2_SOURCE_DESCRIPTIONS[source]}
        </p>
        {!custom && (
          <p className="text-[11px] text-muted-foreground/80">Default</p>
        )}
      </TableCell>
      <TableCell className="px-4 whitespace-normal max-[640px]:hidden">
        {owners.length ? (
          <OwnerList
            owners={owners}
            stacked
            className="text-sm font-medium text-foreground"
          />
        ) : (
          <span className="text-[13px] text-muted-foreground">—</span>
        )}
      </TableCell>
      <TableCell className="pr-6 pl-4 text-right max-[640px]:pr-3 max-[640px]:pl-0">
        <Button
          variant="ghost"
          size="icon"
          aria-label={`Edit ${label}`}
          title={`Edit ${label}`}
          onClick={() => {
            setOpenCount((count) => count + 1);
            setEditing(true);
          }}
          className="text-foreground-2 hover:text-primary-strong"
        >
          <Pencil />
        </Button>
        <EditChannelDialog
          key={openCount}
          source={source}
          info={info}
          open={editing}
          onOpenChange={setEditing}
        />
      </TableCell>
    </TableRow>
  );
}

export function ChannelConfigCard() {
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("all");
  const infoQuery = useChannelInfo({ fresh: true });
  const info = infoQuery.data ?? {};

  const query = search.trim().toLowerCase();
  const channels = WSO2_CHANNEL_SOURCES.filter((source) => {
    const saved = info[source];
    const type = channelType(saved);
    if (typeFilter !== "all" && type !== typeFilter) return false;
    if (!query) return true;
    return [
      WSO2_SOURCE_LABELS[source],
      saved?.description,
      ...(saved?.owners ?? []).flatMap((o) => [o.name, o.email]),
      CHANNEL_TYPE_LABELS[type],
    ].some((text) => text?.toLowerCase().includes(query));
  });

  return (
    <section className="rounded-2xl border border-border bg-card shadow-[0_1px_2px_rgba(15,23,43,0.04)] dark:shadow-none">
      <header className="px-6 pt-[22px] max-[620px]:px-[18px]">
        <h2 className="text-base font-semibold text-foreground">
          Channel configuration
        </h2>
        <p className="mt-0.5 text-[13px] text-muted-foreground">
          Describe each channel and record who owns it
        </p>
      </header>

      <div className="flex flex-wrap items-center gap-3 px-6 pt-5 pb-4 max-[620px]:px-[18px]">
        <div className="relative max-w-md min-w-0 flex-1 basis-60">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            aria-label="Search channels"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by channel, type, description or owner"
            className="pl-9"
          />
        </div>
        <Select
          items={TYPE_FILTER_ITEMS}
          value={typeFilter}
          onValueChange={(value) => setTypeFilter(value as TypeFilter)}
        >
          <SelectTrigger aria-label="Filter by type" className="w-56 max-[620px]:w-full">
            <CalendarClock className="text-primary-strong" />
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {(Object.keys(TYPE_FILTER_ITEMS) as TypeFilter[]).map((value) => (
              <SelectItem key={value} value={value}>
                {TYPE_FILTER_ITEMS[value]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {infoQuery.isError && (
        <Alert variant="destructive" className="mx-6 mb-4 w-auto max-[620px]:mx-[18px]">
          <AlertDescription>
            Couldn&apos;t load saved channel details; showing defaults.
          </AlertDescription>
        </Alert>
      )}

      <Table className="max-[640px]:table-fixed">
        <TableHeader>
          <TableRow className="border-t border-line-soft hover:bg-transparent">
            <TableHead
              scope="col"
              className="w-[30%] pr-4 pl-6 text-xs text-muted-foreground max-[640px]:w-auto max-[640px]:pl-[18px]"
            >
              Channel
            </TableHead>
            <TableHead scope="col" className="w-[16%] px-4 text-xs text-muted-foreground max-[640px]:hidden">
              Type
            </TableHead>
            <TableHead scope="col" className="px-4 text-xs text-muted-foreground max-[640px]:hidden">
              Description
            </TableHead>
            <TableHead scope="col" className="w-[24%] px-4 text-xs text-muted-foreground max-[640px]:hidden">
              Owners
            </TableHead>
            <TableHead
              scope="col"
              className="w-16 pr-6 pl-4 max-[640px]:w-14 max-[640px]:pr-3 max-[640px]:pl-0"
            >
              <span className="sr-only">Actions</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {infoQuery.isLoading ? (
            Array.from({ length: 5 }).map((_, index) => (
              <TableRow key={index} className="h-16 hover:bg-transparent">
                <TableCell className="pr-4 pl-6 max-[640px]:pl-[18px]">
                  <div className="flex items-center gap-3">
                    <Skeleton className="size-[38px] shrink-0 rounded-full" />
                    <Skeleton className="h-3.5 w-32 max-w-full" />
                  </div>
                </TableCell>
                <TableCell className="px-4 max-[640px]:hidden">
                  <Skeleton className="h-5 w-24 rounded-full" />
                </TableCell>
                <TableCell className="px-4 max-[640px]:hidden">
                  <Skeleton className="h-3.5 w-64 max-w-full" />
                </TableCell>
                <TableCell className="px-4 max-[640px]:hidden">
                  <Skeleton className="h-3.5 w-28" />
                </TableCell>
                <TableCell />
              </TableRow>
            ))
          ) : channels.length === 0 ? (
            <TableRow className="hover:bg-transparent">
              <TableCell colSpan={5} className="h-28 text-center text-sm text-muted-foreground">
                No channels match this search
                {typeFilter !== "all" ? " and type" : ""}.
              </TableCell>
            </TableRow>
          ) : (
            channels.map((source) => (
              <ChannelRow key={source} source={source} info={info[source]} />
            ))
          )}
        </TableBody>
      </Table>

      <footer className="border-t border-line-soft px-6 py-3.5 text-[13px] text-muted-foreground max-[620px]:px-[18px]">
        {infoQuery.isLoading
          ? "Loading channels…"
          : `Showing ${channels.length} of ${WSO2_CHANNEL_SOURCES.length} channels`}
      </footer>
    </section>
  );
}
