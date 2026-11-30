import { useCallback, useEffect, useRef, useState } from 'react'
import {
  CUSTOMER_NOTIFICATIONS_REFRESH_EVENT,
  fetchCustomerNotifications,
  fetchUnreadNotificationCount,
  markAllCustomerNotificationsRead,
  markCustomerNotificationRead,
} from '../../lib/notifications.js'

const TYPE_ICONS = {
  ORDER_SUBMITTED: 'list',
  ORDER_APPROVED: 'check',
  ORDER_REJECTED: 'close',
  GCASH_PAYMENT_VERIFIED: 'creditCard',
  COD_PAYMENT_PAID: 'creditCard',
  DELIVERY_SCHEDULED: 'calendar',
  DELIVERY_DATE_CHANGED: 'calendar',
  ORDER_PREPARING: 'box',
  ORDER_OUT_FOR_DELIVERY: 'truck',
  ORDER_DELIVERED: 'check',
}

function formatNotificationDate(value) {
  const date = value ? new Date(value) : null
  return date && !Number.isNaN(date.getTime())
    ? date.toLocaleString('en-PH', { dateStyle: 'medium', timeStyle: 'short' })
    : 'Date unavailable'
}

export default function CustomerNotificationCenter({
  Icon,
  token,
  section,
  pathname,
  onOrderNavigate,
}) {
  const [open, setOpen] = useState(false)
  const [closing, setClosing] = useState(false)
  const [notifications, setNotifications] = useState([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [actionError, setActionError] = useState('')
  const containerRef = useRef(null)
  const triggerRef = useRef(null)
  const closeTimer = useRef(null)

  const refresh = useCallback(async (includeNotifications = true) => {
    setError('')
    try {
      const countPromise = fetchUnreadNotificationCount(token)
      const notificationsPromise = includeNotifications
        ? fetchCustomerNotifications(token)
        : Promise.resolve(null)
      const [nextCount, nextNotifications] = await Promise.all([
        countPromise,
        notificationsPromise,
      ])
      setUnreadCount(nextCount)
      if (nextNotifications) setNotifications(nextNotifications)
    } catch (requestError) {
      if (includeNotifications) {
        setError(requestError.message || 'Unable to load notifications.')
      }
    }
  }, [token])

  const loadNotifications = useCallback(async () => {
    setLoading(true)
    await refresh(true)
    setLoading(false)
  }, [refresh])

  useEffect(() => {
    if (!token) return undefined
    function refreshAfterAction() {
      if (open) loadNotifications()
      else refresh(false)
    }
    const refreshTimer = window.setTimeout(() => {
      if (open) loadNotifications()
      else refresh(false)
    }, 0)
    const intervalId = window.setInterval(() => refresh(open), 60000)
    window.addEventListener(CUSTOMER_NOTIFICATIONS_REFRESH_EVENT, refreshAfterAction)
    return () => {
      window.clearTimeout(refreshTimer)
      window.clearInterval(intervalId)
      window.removeEventListener(CUSTOMER_NOTIFICATIONS_REFRESH_EVENT, refreshAfterAction)
    }
  }, [loadNotifications, open, pathname, refresh, section, token])

  useEffect(() => {
    if (!open) return undefined
    function handlePointerDown(event) {
      if (!containerRef.current?.contains(event.target)) closePanel()
    }
    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        closePanel()
        triggerRef.current?.focus()
      }
    }
    document.addEventListener('mousedown', handlePointerDown)
    document.addEventListener('touchstart', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      document.removeEventListener('touchstart', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  })

  useEffect(() => () => window.clearTimeout(closeTimer.current), [])

  function closePanel() {
    setOpen(false)
    setClosing(true)
    window.clearTimeout(closeTimer.current)
    closeTimer.current = window.setTimeout(() => setClosing(false), 140)
  }

  function togglePanel() {
    if (open) {
      closePanel()
      return
    }
    window.clearTimeout(closeTimer.current)
    setClosing(false)
    setOpen(true)
  }

  async function markRead(notification) {
    if (notification.isRead) return true
    setActionError('')
    try {
      await markCustomerNotificationRead(token, notification.id)
      setNotifications((current) => current.map((item) => (
        item.id === notification.id ? { ...item, isRead: true } : item
      )))
      setUnreadCount((count) => Math.max(0, count - 1))
      return true
    } catch (requestError) {
      setActionError(requestError.message || 'Unable to mark notification as read.')
      return false
    }
  }

  async function openNotification(notification) {
    if (!await markRead(notification)) return
    if (notification.relatedOrderId != null) {
      onOrderNavigate(notification.relatedOrderId)
      closePanel()
    }
  }

  async function markAllRead() {
    setActionError('')
    try {
      await markAllCustomerNotificationsRead(token)
      setNotifications((current) => current.map((item) => ({ ...item, isRead: true })))
      setUnreadCount(0)
    } catch (requestError) {
      setActionError(requestError.message || 'Unable to mark notifications as read.')
    }
  }

  const visible = open || closing

  return (
    <div className="relative" ref={containerRef}>
      <button
        ref={triggerRef}
        type="button"
        aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ''}`}
        aria-expanded={open}
        aria-controls="customer-notifications-panel"
        onClick={togglePanel}
        className="relative flex h-10 w-10 items-center justify-center rounded-lg border border-line transition-colors hover:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-leaf"
      >
        <Icon name="bell" />
        {unreadCount > 0 && (
          <span
            aria-label={`${unreadCount} unread notifications`}
            className="absolute -right-1 -top-1 flex min-h-5 min-w-5 items-center justify-center rounded-full bg-gold-deep px-1 text-[10px] font-bold leading-none text-white"
          >
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {visible && (
        <section
          id="customer-notifications-panel"
          role="dialog"
          aria-label="Notifications"
          aria-modal="false"
          aria-hidden={closing || undefined}
          inert={closing}
          className={`absolute right-0 top-full z-50 mt-2 flex max-h-[min(75vh,34rem)] w-[min(24rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-xl border border-line bg-white shadow-xl transition-opacity duration-150 motion-safe:animate-[notification-open_160ms_ease-out] motion-reduce:animate-none motion-reduce:transition-none ${
            closing ? 'pointer-events-none opacity-0' : ''
          }`}
        >
          <header className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
            <div>
              <h2 className="font-display text-base font-bold">Notifications</h2>
              <p className="text-xs text-mute">
                {unreadCount ? `${unreadCount} unread` : 'You are all caught up'}
              </p>
            </div>
            <div className="flex items-center gap-3">
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={markAllRead}
                  className="text-xs font-semibold text-leaf hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-leaf"
                >
                  Mark all read
                </button>
              )}
              <button
                type="button"
                aria-label="Close notifications"
                onClick={closePanel}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-mute hover:bg-surface hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-leaf"
              >
                <Icon name="close" className="h-4 w-4" />
              </button>
            </div>
          </header>

          {actionError && (
            <p role="alert" className="border-b border-red-100 bg-red-50 px-4 py-2 text-sm text-red-700">
              {actionError}
            </p>
          )}
          {loading ? (
            <p role="status" className="p-8 text-center text-sm text-mute">
              Loading your notifications...
            </p>
          ) : error ? (
            <div className="p-6 text-center">
              <p role="alert" className="text-sm text-red-700">{error}</p>
              <button
                type="button"
                onClick={loadNotifications}
                className="mt-3 text-sm font-semibold text-leaf hover:underline"
              >
                Retry
              </button>
            </div>
          ) : notifications.length === 0 ? (
            <p className="p-8 text-center text-sm text-mute">
              No notifications yet. We will let you know when something changes with your orders.
            </p>
          ) : (
            <ul className="overflow-y-auto overscroll-contain">
              {notifications.map((notification) => (
                <li
                  key={notification.id}
                  className={`flex gap-3 border-b border-line px-4 py-3 last:border-b-0 ${
                    notification.isRead ? 'bg-white' : 'bg-gold-soft/40'
                  }`}
                >
                  <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-leaf-soft text-leaf-deep">
                    <Icon name={TYPE_ICONS[notification.notificationType] || 'bell'} className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <button
                      type="button"
                      onClick={() => openNotification(notification)}
                      className="block w-full text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-leaf"
                    >
                      <span className="flex items-start gap-2">
                        <span className="min-w-0 flex-1 text-sm font-semibold">{notification.title}</span>
                        {!notification.isRead && (
                          <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-leaf" aria-label="Unread" />
                        )}
                      </span>
                      <span className="mt-1 block text-sm leading-snug text-mute">
                        {notification.message}
                      </span>
                      <time
                        dateTime={notification.createdAt || undefined}
                        className="mt-2 block text-xs text-mute"
                      >
                        {formatNotificationDate(notification.createdAt)}
                      </time>
                    </button>
                    {!notification.isRead && (
                      <button
                        type="button"
                        onClick={() => markRead(notification)}
                        className="mt-2 text-xs font-semibold text-leaf hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-leaf"
                      >
                        Mark as read
                      </button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  )
}
