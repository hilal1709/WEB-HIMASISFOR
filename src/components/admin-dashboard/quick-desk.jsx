import Link from 'next/link'
import { ADMIN_MODULE_GROUPS } from '@/lib/admin-modules'

export function QuickDesk() {
  return (
    <div className="grid gap-8 md:grid-cols-2 xl:grid-cols-3">
      {ADMIN_MODULE_GROUPS.map((group) => (
        <section key={group.title} aria-label={group.title}>
          <h3 className="border-b border-navy/15 pb-3 font-serif text-xl text-navy">{group.title}</h3>
          <ul>
            {group.items.map((item) => (
              <li key={item.href} className="border-b border-navy/10">
                <Link
                  href={item.href}
                  className="group flex min-h-12 items-center justify-between gap-4 py-3 text-sm font-medium text-text transition-colors hover:text-maroon focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-maroon"
                >
                  <span>{item.label}</span>
                  <span aria-hidden="true" className="text-maroon transition-transform group-hover:translate-x-1">→</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}
