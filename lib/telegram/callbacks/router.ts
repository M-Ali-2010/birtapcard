/**
 * lib/telegram/callbacks/router.ts
 *
 * Единая точка маршрутизации inline-callback'ов (callback_data).
 * Вместо длинной цепочки if/else — таблица префиксов. Каждый новый раздел
 * (Phase 1+: owner/branch/admin модули) регистрирует здесь свой префикс,
 * не трогая остальной код.
 */

import { sendMessage, answerCallback } from '@/lib/telegram/bot'
import { findProfile } from '@/lib/telegram/db'
import { menuForRole } from '@/lib/telegram/keyboards/menus'
import type { TgCallbackQuery } from '@/lib/telegram/types'
import { handleReport, handleCustomRangeRequest } from '@/lib/telegram/handlers/report'
import {
  handleSubscriptionMenu,
  handlePayStart,
  handlePayPlan,
  handlePayConfirmRequest,
  handlePayHistory,
} from '@/lib/telegram/handlers/subscription'
import { handleAdminApprove, handleAdminReject, handleReceiptView } from '@/lib/telegram/handlers/admin'
import { handleBranchRanking, handleOwnLinks } from '@/lib/telegram/handlers/branches'
import { handleExportReport } from '@/lib/telegram/handlers/export'
import { handleLeadsList, handleLeadStatus } from '@/lib/telegram/handlers/leads'
import { handleNotifyMenu, handleNotifyHour, handleNotifyToggle, handleNotifySetup } from '@/lib/telegram/handlers/notify'
import {
  handleSupportMenu, handleSupportWrite, handleSupportReplyStart, handleSupportInbox,
} from '@/lib/telegram/handlers/support'
import {
  handlePlatformStats, handleCompanies, handleCompanyReport, handleBroadcastSend, handleBroadcastCancel, handleBroadcastStart,
} from '@/lib/telegram/handlers/platform'
import {
  handleAdminSubscriptions,
  handleAdminBranchSubDetail,
  handleAdminExtendSub,
} from '@/lib/telegram/handlers/subscriptionsAdmin'
import { handleAdminPayments } from '@/lib/telegram/handlers/paymentsAdmin'
import { handleAdminUsers } from '@/lib/telegram/handlers/usersAdmin'
import { handleAdminBotControl, handleAdminSendTestReport } from '@/lib/telegram/handlers/botAdmin'
import {
  handleSalesWhat,
  handleSalesPlans,
  handleSalesPlan,
  handleSalesContacts,
  handleLeadStart,
} from '@/lib/telegram/handlers/sales'

/**
 * Точные совпадения callback_data → обработчик.
 */
const EXACT_ROUTES: Record<string, (chatId: number, telegramId: number, cbId: string) => Promise<void>> = {
  sub_menu: async (chatId, telegramId, cbId) => {
    await answerCallback(cbId)
    await handleSubscriptionMenu(chatId, telegramId)
  },
  pay_start: async (chatId, _telegramId, cbId) => {
    await answerCallback(cbId)
    await handlePayStart(chatId)
  },
  pay_history: async (chatId, telegramId, cbId) => {
    await answerCallback(cbId)
    await handlePayHistory(chatId, telegramId)
  },
  'sales:what': async (chatId, _telegramId, cbId) => {
    await answerCallback(cbId)
    await handleSalesWhat(chatId)
  },
  'sales:plans': async (chatId, _telegramId, cbId) => {
    await answerCallback(cbId)
    await handleSalesPlans(chatId)
  },
  'sales:contacts': async (chatId, _telegramId, cbId) => {
    await answerCallback(cbId)
    await handleSalesContacts(chatId)
  },
  'lead:start': async (chatId, telegramId, cbId) => {
    await answerCallback(cbId)
    await handleLeadStart(chatId, telegramId)
  },
  'support:write': async (chatId, telegramId, cbId) => {
    await answerCallback(cbId)
    await handleSupportWrite(chatId, telegramId)
  },
  'support:menu': async (chatId, telegramId, cbId) => {
    await answerCallback(cbId)
    await handleSupportMenu(chatId, telegramId)
  },
  'support:inbox': async (chatId, telegramId, cbId) => {
    await answerCallback(cbId)
    await handleSupportInbox(chatId, telegramId)
  },
  'platform:stats': async (chatId, telegramId, cbId) => {
    await answerCallback(cbId)
    await handlePlatformStats(chatId, telegramId)
  },
  'platform:companies': async (chatId, telegramId, cbId) => {
    await answerCallback(cbId)
    await handleCompanies(chatId, telegramId)
  },
  'broadcast:send': async (chatId, telegramId, cbId) => {
    await answerCallback(cbId)
    await handleBroadcastSend(chatId, telegramId)
  },
  'broadcast:cancel': async (chatId, telegramId, cbId) => {
    await answerCallback(cbId)
    await handleBroadcastCancel(chatId, telegramId)
  },
  notify_menu: async (chatId, telegramId, cbId) => {
    await answerCallback(cbId)
    await handleNotifyMenu(chatId, telegramId)
  },
  notify_toggle: async (chatId, telegramId, cbId) => {
    await handleNotifyToggle(chatId, telegramId, cbId)
  },
  notify_setup: async (chatId, telegramId, cbId) => {
    await handleNotifySetup(chatId, telegramId, cbId)
  },
  mylinks: async (chatId, telegramId, cbId) => {
    await answerCallback(cbId)
    await handleOwnLinks(chatId, telegramId)
  },
  main_menu: async (chatId, telegramId, cbId) => {
    await answerCallback(cbId)
    const profile = await findProfile(telegramId)
    await sendMessage(chatId, '🏠 Главное меню:', { reply_markup: menuForRole(profile?.role) })
  },
  'platform:broadcast': async (chatId, telegramId, cbId) => {
    await answerCallback(cbId)
    await handleBroadcastStart(chatId, telegramId)
  },
  'admin:users': async (chatId, telegramId, cbId) => {
    await answerCallback(cbId)
    await handleAdminUsers(chatId, telegramId)
  },
}

/**
 * Префиксные маршруты вида "prefix:arg" → обработчик(chatId, telegramId, arg, cbId).
 */
const PREFIX_ROUTES: Record<string, (chatId: number, telegramId: number, arg: string, cbId: string) => Promise<void>> = {
  'report:': async (chatId, telegramId, arg, cbId) => {
    await answerCallback(cbId)
    if (arg === 'custom') {
      await handleCustomRangeRequest(chatId, telegramId)
      return
    }
    await handleReport(chatId, telegramId, arg)
  },
  // Супер-админ: отчёт по заведению (co:<id>[:период] / co:<id>:pts:<период>)
  'co:': async (chatId, telegramId, arg, cbId) => {
    await answerCallback(cbId)
    await handleCompanyReport(chatId, telegramId, arg)
  },
  'rank:': async (chatId, telegramId, arg, cbId) => {
    await answerCallback(cbId)
    await handleBranchRanking(chatId, telegramId, arg)
  },
  'export:': async (chatId, telegramId, arg, cbId) => {
    await answerCallback(cbId)
    await handleExportReport(chatId, telegramId, arg)
  },
  'sales:plan:': async (chatId, _telegramId, arg, cbId) => {
    await answerCallback(cbId)
    await handleSalesPlan(chatId, arg)
  },
  'lead:start:': async (chatId, telegramId, arg, cbId) => {
    await answerCallback(cbId)
    await handleLeadStart(chatId, telegramId, arg)
  },
  'leads:': async (chatId, telegramId, arg, cbId) => {
    await answerCallback(cbId)
    await handleLeadsList(chatId, telegramId, arg)
  },
  'lead_set:': async (chatId, telegramId, arg, cbId) => {
    await handleLeadStatus(cbId, chatId, telegramId, arg)
  },
  'support_reply:': async (chatId, telegramId, arg, cbId) => {
    await answerCallback(cbId)
    await handleSupportReplyStart(chatId, telegramId, arg)
  },
  'notify_hour:': async (chatId, telegramId, arg, cbId) => {
    await handleNotifyHour(chatId, telegramId, arg, cbId)
  },
  'pay_plan:': async (chatId, telegramId, arg, cbId) => {
    await answerCallback(cbId)
    await handlePayPlan(chatId, telegramId, arg)
  },
  'pay_confirm:': async (chatId, telegramId, _arg, cbId) => {
    await answerCallback(cbId)
    await handlePayConfirmRequest(chatId, telegramId)
  },
  'approve_receipt:': async (_chatId, telegramId, arg, cbId) => {
    // answerCallback вызывается внутри handleAdminApprove (текст зависит от результата)
    await handleAdminApprove(cbId, telegramId, arg)
  },
  'reject_receipt:': async (_chatId, telegramId, arg, cbId) => {
    await handleAdminReject(cbId, telegramId, arg)
  },
  'receipt_view:': async (chatId, telegramId, arg, cbId) => {
    await handleReceiptView(cbId, chatId, telegramId, arg)
  },
  'sub_adm:': async (chatId, telegramId, arg, cbId) => {
    if (arg.startsWith('f:')) {
      await answerCallback(cbId)
      await handleAdminSubscriptions(chatId, telegramId, arg.slice(2))
    } else if (arg.startsWith('view:')) {
      await answerCallback(cbId)
      await handleAdminBranchSubDetail(chatId, telegramId, arg.slice(5))
    } else if (arg.startsWith('ext:')) {
      await handleAdminExtendSub(cbId, chatId, telegramId, arg.slice(4))
    }
  },
  'pay_adm:': async (chatId, telegramId, arg, cbId) => {
    if (arg.startsWith('f:')) {
      await answerCallback(cbId)
      await handleAdminPayments(chatId, telegramId, arg.slice(2))
    }
  },
  'tg_adm:': async (chatId, telegramId, arg, cbId) => {
    await answerCallback(cbId)
    if (arg === 'test_report') {
      await handleAdminSendTestReport(chatId, telegramId)
    } else if (arg === 'refresh') {
      await handleAdminBotControl(chatId, telegramId)
    }
  },
}

export async function handleCallback(cb: TgCallbackQuery) {
  const chatId = cb.message?.chat.id
  if (!chatId) return

  const telegramId = cb.from.id
  const data = cb.data ?? ''

  const exact = EXACT_ROUTES[data]
  if (exact) {
    await exact(chatId, telegramId, cb.id)
    return
  }

  for (const prefix of Object.keys(PREFIX_ROUTES)) {
    if (data.startsWith(prefix)) {
      const arg = data.slice(prefix.length)
      await PREFIX_ROUTES[prefix](chatId, telegramId, arg, cb.id)
      return
    }
  }

  await answerCallback(cb.id, 'Неизвестная команда')
}
