import { useMemo } from "react";
import { zeroAddress, type Address } from "viem";
import { useReadContract } from "wagmi";
import { sepolia } from "wagmi/chains";

import { contractAddress } from "../contracts/notebook";
import { notebookAbi } from "../contracts/notebookAbi";

export type ChainNote = {
  id: bigint;
  author: Address;
  title: string;
  content: string;
  createdAt: bigint;
  updatedAt: bigint;
};

export function useNotes(
  author: Address | undefined,
  page: number,
  pageSize: number,
) {
  const enabled = Boolean(author && contractAddress);
  const offset = BigInt((page - 1) * pageSize);

  // 合约分页采用“创建顺序 + offset”语义。每次切页都重新读取，避免用户
  // 刚刚创建/删除后命中 8 秒内的旧缓存，看到已经过期的分页内容。
  const notesQuery = useReadContract({
    address: contractAddress ?? zeroAddress,
    abi: notebookAbi,
    functionName: "getNotes",
    args: [author ?? zeroAddress, offset, BigInt(pageSize)],
    chainId: sepolia.id,
    query: { enabled, staleTime: 0 },
  });

  const countQuery = useReadContract({
    address: contractAddress ?? zeroAddress,
    abi: notebookAbi,
    functionName: "noteCount",
    args: [author ?? zeroAddress],
    chainId: sepolia.id,
    query: { enabled, staleTime: 0 },
  });

  const notes = useMemo<ChainNote[]>(() => {
    if (!notesQuery.data) return [];
    // 只调整当前页的视觉顺序，不改变合约的全局 offset 分页语义。
    return [...notesQuery.data]
      .map((note) => ({ ...note }))
      .sort((a, b) => Number(b.updatedAt - a.updatedAt));
  }, [notesQuery.data]);

  const total = Number(countQuery.data ?? 0n);
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  async function refetch() {
    await Promise.all([notesQuery.refetch(), countQuery.refetch()]);
  }

  return {
    notes,
    total,
    totalPages,
    isLoading: notesQuery.isLoading || countQuery.isLoading,
    isRefetching: notesQuery.isRefetching || countQuery.isRefetching,
    error: notesQuery.error ?? countQuery.error,
    refetch,
  };
}
