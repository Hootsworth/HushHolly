'use client'

import { useState } from 'react'
import Image from 'next/image'
import { webLink, type Wish, type Mail } from '@/lib/exchange'
import { ReactionRow } from './SantaMail'
import { ArrowIcon } from './Icons'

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

export function LinkEditor({ initial }: { initial: Wish[] }) {
  const [items, setItems] = useState(initial)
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
              onClick={() => setItems(items.filter((i) => i !== item))}
            >
              Remove
            </button>
          </div>
          <div className="grid grid-cols-1 gap-2 min-[410px]:grid-cols-[minmax(0,1fr)_7rem]">
            <input
              className="field"
              aria-label="Gift name"
              name="giftTitle"
              maxLength={100}
              defaultValue={item.title}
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
              defaultValue={item.price ?? ''}
              placeholder="Price ($)"
            />
          </div>
          <input
            className="field"
            aria-label="Product link"
            type="url"
            name="giftLink"
            maxLength={2048}
            defaultValue={item.link}
            placeholder="https://shop.com/product"
            required
          />
          <div className="flex items-center gap-3">
            <input
              className="field"
              name="giftImage"
              aria-label="Preview image link"
              type="url"
              placeholder="Image URL (optional)"
              maxLength={2048}
              defaultValue={item.image}
              onBlur={(event) =>
                setItems(items.map((i) => (i === item ? { ...i, image: event.target.value } : i)))
              }
            />
            {item.image && <Thumbnail key={item.image} url={item.image} />}
          </div>
          <p className="text-xs text-muted">
            Use HTTPS links. For a photo, paste the direct image address.
          </p>
        </div>
      ))}
      {items.length < 12 && (
        <button
          type="button"
          onClick={() =>
            setItems([
              ...items,
              { key: crypto.randomUUID(), title: '', link: '', image: '', price: null },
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
