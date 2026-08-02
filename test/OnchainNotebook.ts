import assert from "node:assert/strict";
import { describe, it } from "node:test";

import hre from "hardhat";

const { viem, networkHelpers } = await hre.network.create();

describe("OnchainNotebook", () => {
  async function deployNotebookFixture() {
    const notebook = await viem.deployContract("OnchainNotebook");
    const [owner, other] = await viem.getWalletClients();
    return { notebook, owner, other };
  }

  it("starts empty and creates a note for the caller", async () => {
    const { notebook, owner } = await networkHelpers.loadFixture(
      deployNotebookFixture,
    );

    assert.equal(await notebook.read.nextNoteId(), 1n);
    assert.equal(await notebook.read.totalActiveNotes(), 0n);

    await notebook.write.createNote(["第一条笔记", "Hello, Sepolia!"]);

    const note = await notebook.read.getNote([1n]);
    assert.equal(note.id, 1n);
    assert.equal(note.author.toLowerCase(), owner.account.address.toLowerCase());
    assert.equal(note.title, "第一条笔记");
    assert.equal(note.content, "Hello, Sepolia!");
    assert.equal(await notebook.read.noteCount([owner.account.address]), 1n);
    assert.equal(await notebook.read.totalActiveNotes(), 1n);
  });

  it("lets only the author update and delete a note", async () => {
    const { notebook, other } = await networkHelpers.loadFixture(
      deployNotebookFixture,
    );
    await notebook.write.createNote(["标题", "正文"]);

    await assert.rejects(
      notebook.write.updateNote([1n, "攻击修改", "不应成功"], {
        account: other.account,
      }),
    );
    await assert.rejects(
      notebook.write.deleteNote([1n], { account: other.account }),
    );

    await notebook.write.updateNote([1n, "新标题", "新正文"]);
    const updated = await notebook.read.getNote([1n]);
    assert.equal(updated.title, "新标题");
    assert.equal(updated.content, "新正文");

    await notebook.write.deleteNote([1n]);
    await assert.rejects(notebook.read.getNote([1n]));
    assert.equal(await notebook.read.totalActiveNotes(), 0n);
  });

  it("enforces byte limits and allows an empty body", async () => {
    const { notebook } = await networkHelpers.loadFixture(
      deployNotebookFixture,
    );

    await notebook.write.createNote(["a".repeat(128), ""]);
    await assert.rejects(notebook.write.createNote(["a".repeat(129), ""]));
    await assert.rejects(notebook.write.createNote([" \t\n", ""]));
    await assert.rejects(
      notebook.write.createNote(["正常标题", "b".repeat(2049)]),
    );

    // 一个“链”字是 3 个 UTF-8 bytes：42 个有效，43 个超过 128 bytes。
    await notebook.write.createNote(["链".repeat(42), "多字节标题"]);
    await assert.rejects(
      notebook.write.createNote(["链".repeat(43), "多字节标题"]),
    );
  });

  it("paginates active notes and keeps indexes valid after deletion", async () => {
    const { notebook, owner } = await networkHelpers.loadFixture(
      deployNotebookFixture,
    );
    await notebook.write.createNote(["A", "1"]);
    await notebook.write.createNote(["B", "2"]);
    await notebook.write.createNote(["C", "3"]);

    const firstPage = await notebook.read.getNotes([
      owner.account.address,
      0n,
      2n,
    ]);
    assert.deepEqual(
      firstPage.map((note) => note.id),
      [1n, 2n],
    );

    await notebook.write.deleteNote([2n]);
    const afterMiddleDelete = await notebook.read.getNotes([
      owner.account.address,
      0n,
      50n,
    ]);
    assert.deepEqual(
      new Set(afterMiddleDelete.map((note) => note.id)),
      new Set([1n, 3n]),
    );

    // 删除被 swap 移动后的记录，验证其索引已同步更新。
    await notebook.write.deleteNote([3n]);
    const remaining = await notebook.read.getNotes([
      owner.account.address,
      0n,
      50n,
    ]);
    assert.deepEqual(remaining.map((note) => note.id), [1n]);
  });

  it("returns an empty page beyond the end and rejects unsafe page sizes", async () => {
    const { notebook, owner } = await networkHelpers.loadFixture(
      deployNotebookFixture,
    );

    const empty = await notebook.read.getNotes([
      owner.account.address,
      999n,
      10n,
    ]);
    assert.equal(empty.length, 0);
    await assert.rejects(
      notebook.read.getNotes([owner.account.address, 0n, 0n]),
    );
    await assert.rejects(
      notebook.read.getNotes([owner.account.address, 0n, 51n]),
    );
  });

  it("keeps different authors isolated", async () => {
    const { notebook, owner, other } = await networkHelpers.loadFixture(
      deployNotebookFixture,
    );
    await notebook.write.createNote(["Owner", "one"]);
    await notebook.write.createNote(["Other", "two"], {
      account: other.account,
    });

    assert.equal(await notebook.read.noteCount([owner.account.address]), 1n);
    assert.equal(await notebook.read.noteCount([other.account.address]), 1n);
    assert.equal(await notebook.read.totalActiveNotes(), 2n);

    const ownerNotes = await notebook.read.getNotes([
      owner.account.address,
      0n,
      10n,
    ]);
    const otherNotes = await notebook.read.getNotes([
      other.account.address,
      0n,
      10n,
    ]);
    assert.equal(ownerNotes[0]?.title, "Owner");
    assert.equal(otherNotes[0]?.title, "Other");
  });

  it("rejects direct ETH transfers", async () => {
    const { notebook, owner } = await networkHelpers.loadFixture(
      deployNotebookFixture,
    );

    await assert.rejects(
      owner.sendTransaction({
        to: notebook.address,
        value: 1n,
      }),
    );
  });
});
