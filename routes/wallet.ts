/*
 * Copyright (c) 2014-2026 Bjoern Kimminich & the OWASP Juice Shop contributors.
 * SPDX-License-Identifier: MIT
 */

import { type Request, type Response, type NextFunction } from 'express'
import { WalletModel } from '../models/wallet'
import { CardModel } from '../models/card'

const MIN_WALLET_TOP_UP = 10
const MAX_WALLET_TOP_UP = 1000

const getValidWalletTopUp = (balance: unknown): number | null => {
  const normalizedBalance = String(balance)
  const topUp = Number.parseFloat(normalizedBalance)
  const hasValidFormat = /^\d+(?:\.\d{1,2})?$/.test(normalizedBalance)

  if (
    !hasValidFormat ||
    !Number.isFinite(topUp) ||
    topUp < MIN_WALLET_TOP_UP ||
    topUp > MAX_WALLET_TOP_UP
  ) {
    return null
  }

  return topUp
}

export function getWalletBalance () {
  return async (req: Request, res: Response, next: NextFunction) => {
    const wallet = await WalletModel.findOne({ where: { UserId: req.body.UserId } })
    if (wallet != null) {
      res.status(200).json({ status: 'success', data: wallet.balance })
    } else {
      res.status(404).json({ status: 'error' })
    }
  }
}

export function addWalletBalance () {
  return async (req: Request, res: Response, next: NextFunction) => {
    const cardId = req.body.paymentId
    const card = cardId ? await CardModel.findOne({ where: { id: cardId, UserId: req.body.UserId } }) : null
    if (card != null) {
      const topUp = getValidWalletTopUp(req.body.balance)

      if (topUp == null) {
        res.status(400).json({
          status: 'error',
          message: `Amount must be between ${MIN_WALLET_TOP_UP} and ${MAX_WALLET_TOP_UP}.`
        })
        return
      }

      try {
        await WalletModel.increment({ balance: topUp }, { where: { UserId: req.body.UserId } })
        res.status(200).json({ status: 'success', data: topUp })
      } catch {
        res.status(404).json({ status: 'error' })
      }
    } else {
      res.status(402).json({ status: 'error', message: 'Payment not accepted.' })
    }
  }
}
