'use client'

import { useState } from 'react'
import Image from 'next/image'
import { fetchLinkPreviewAction } from '@/app/(frontend)/actions'
import { webLink, type Wish, type Mail } from '@/lib/exchange'
import ChristmasLoader from './ChristmasLoader'
import { ReactionRow } from './SantaMail'
import { ArrowIcon, SparkleIcon } from './Icons'

function Thumbnail({ url }: { url: string }) {
  const [failed, setFailed] = useState(false)
  const src = webLink(url)
  return (
    <Image
      width={88}
      height={88}
      alt=""
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      src={!failed && src ? src : '/present.webp'}
      className="size-16 shrink-0 bg-paper object-contain sm:size-20"
    />
  )
}

export function Products({ links, mail, roomID }: { links: Wish[]; mail: Mail; roomID?: string }) {
  if (!links.length) return null
  return (
    <ul className="mt-4 divide-y divide-rule border-t border-rule">
      {links.map((item) => (
        <li key={item.key} className="flex gap-3 py-4 sm:gap-4">
          <Thumbnail key={item.image} url={item.image} />
          <div className="min-w-0 grow">
            <a
              href={item.link}
              target="_blank"
              rel="noreferrer noopener"
              className="group flex flex-col items-start justify-between gap-1 font-semibold wrap-anywhere hover:text-cherry min-[480px]:flex-row min-[480px]:gap-3"
            >
              <span>
                {item.title}{' '}
                <ArrowIcon className="inline size-4 -rotate-45 text-cherry transition-transform group-hover:translate-x-0.5" />
              </span>
              {item.price !== null && (
                <span className="shrink-0 text-cherry">${item.price.toFixed(2)}</span>
              )}
            </a>
            <p className="text-sm wrap-anywhere text-muted">{new URL(item.link).hostname}</p>
            <ReactionRow item={item.key} value={mail.reactions[item.key]} roomID={roomID} />
          </div>
        </li>
      ))}
    </ul>
  )
}

type EditableWish = {
  key: string
  title: string
  link: string
  image: string
  priceText: string
  loading: boolean
  status: string
}

function toEditable(item: Wish): EditableWish {
  return {
    key: item.key,
    title: item.title,
    link: item.link,
    image: item.image,
    priceText: item.price !== null ? String(item.price) : '',
    loading: false,
    status: '',
  }
}

export function LinkEditor({ initial }: { initial: Wish[] }) {
  const [items, setItems] = useState<EditableWish[]>(() => initial.map(toEditable))

  function patchItem(key: string, updater: (item: EditableWish) => EditableWish) {
    setItems((prev) => prev.map((entry) => (entry.key === key ? updater(entry) : entry)))
  }

  async function runAutoFill(key: string, url: string, overwriteExisting: boolean) {
    const valid = webLink(url.trim())
    if (!valid) {
      if (overwriteExisting) {
        patchItem(key, (entry) => ({
          ...entry,
          status: 'Enter a valid HTTPS product link first.',
        }))
      }
      return
    }

    patchItem(key, (entry) => ({
      ...entry,
      loading: true,
      status: '',
    }))

    const result = await fetchLinkPreviewAction(valid).catch(() => ({
      ok: false as const,
      note: "Couldn't read details from that page — you can fill them in manually.",
    }))

    patchItem(key, (entry) => {
      if (!result.ok) {
        return { ...entry, loading: false, status: result.note }
      }
      const nextTitle = overwriteExisting || !entry.title ? result.title || entry.title : entry.title
      const nextImage = overwriteExisting || !entry.image ? result.image || entry.image : entry.image
      const nextPrice =
        overwriteExisting || !entry.priceText
          ? result.price !== null
            ? String(result.price)
            : entry.priceText
          : entry.priceText

      return {
        ...entry,
        loading: false,
        title: nextTitle,
        image: nextImage,
        priceText: nextPrice,
        status: 'Auto-filled from link. You can edit any field below.',
      }
    })
  }

  return (
    <fieldset className="min-w-0 sm:col-span-2">
      <legend className="form-label">Wishlist links</legend>
      {items.map((item, index) => (
        <div
          key={item.key}
          className="mb-3 grid min-w-0 grid-cols-1 gap-2 border border-rule bg-white/35 p-3"
        >
          <input type="hidden" name="giftKey" value={item.key} />
          <div className="flex items-center justify-between text-sm">
            <span className="caption">Gift {index + 1}</span>
            <button
              type="button"
              className="ink-link min-h-9 font-semibold text-cherry"
              aria-label={`Remove gift ${index + 1}`}
              onClick={() => setItems((prev) => prev.filter((i) => i.key !== item.key))}
            >
              Remove
            </button>
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-[minmax(0,1fr)_auto]">
            <input
              className="field"
              aria-label="Product link"
              type="url"
              name="giftLink"
              maxLength={2048}
              value={item.link}
              onChange={(event) => {
                const value = event.target.value
                patchItem(item.key, (entry) => ({ ...entry, link: value, status: '' }))
              }}
              onPaste={(event) => {
                const pasted = event.clipboardData.getData('text').trim()
                if (webLink(pasted)) {
                  void runAutoFill(item.key, pasted, false)
                }
              }}
              placeholder="Paste a product link (https://shop.com/product)"
              required
            />
            <button
              type="button"
              disabled={item.loading || !webLink(item.link.trim())}
              onClick={() => void runAutoFill(item.key, item.link, true)}
              className="inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-xs border border-cherry/45 bg-white px-3 text-sm font-semibold text-cherry transition hover:bg-cherry/5"
            >
              {item.loading ? (
                <ChristmasLoader label="Fetching details…" />
              ) : (
                <>
                  <SparkleIcon className="size-4" />
                  Auto-fill
                </>
              )}
            </button>
          </div>
          {item.status && (
            <p className="text-xs text-muted" role="status">
              {item.status}
            </p>
          )}
          <div className="grid grid-cols-1 gap-2 min-[410px]:grid-cols-[minmax(0,1fr)_7rem]">
            <input
              className="field"
              aria-label="Gift name"
              name="giftTitle"
              maxLength={100}
              value={item.title}
              onChange={(event) => {
                const value = event.target.value
                patchItem(item.key, (entry) => ({ ...entry, title: value }))
              }}
              required
              placeholder="Gift name"
            />
            <input
              className="field"
              aria-label="Price in dollars"
              name="giftPrice"
              min="0"
              max="100000"
              type="number"
              step="0.01"
              value={item.priceText}
              onChange={(event) => {
                const value = event.target.value
                patchItem(item.key, (entry) => ({ ...entry, priceText: value }))
              }}
              placeholder="Price ($)"
            />
          </div>
          <div className="flex items-center gap-3">
            <input
              className="field"
              name="giftImage"
              aria-label="Preview image link"
              type="url"
              placeholder="Image URL (optional)"
              maxLength={2048}
              value={item.image}
              onChange={(event) => {
                const value = event.target.value
                patchItem(item.key, (entry) => ({ ...entry, image: value }))
              }}
            />
            {item.image && <Thumbnail key={item.image} url={item.image} />}
          </div>
          <p className="text-xs text-muted">
            Paste an HTTPS link to auto-fill details, or edit any field manually.
          </p>
        </div>
      ))}
      {items.length < 12 && (
        <button
          type="button"
          onClick={() =>
            setItems((prev) => [
              ...prev,
              {
                key: crypto.randomUUID(),
                title: '',
                link: '',
                image: '',
                priceText: '',
                loading: false,
                status: '',
              },
            ])
          }
          className="min-h-11 border border-dashed border-cherry/50 px-4 py-2 text-sm font-semibold text-cherry transition hover:bg-cherry/5"
        >
          + Add gift link
        </button>
      )}
    </fieldset>
  )
}
