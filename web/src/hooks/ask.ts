import { useMutation } from '@tanstack/react-query'

import { askJudge } from '@/apis/ask'

export const useAskMutation = () =>
  useMutation({
    mutationKey: ['ask'],
    mutationFn: askJudge,
  })
