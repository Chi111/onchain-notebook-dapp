// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

/// @title 链上记事本
/// @notice 每个地址可以创建、编辑和删除自己的公开链上笔记。
/// @dev 所有标题与正文都会永久出现在交易历史中；删除只清理当前合约状态，
///      不能抹除历史 calldata、归档节点或区块浏览器已经保存的数据。
contract OnchainNotebook {
    uint256 public constant MAX_TITLE_BYTES = 128;
    uint256 public constant MAX_CONTENT_BYTES = 2048;
    uint256 public constant MAX_PAGE_SIZE = 50;

    struct Note {
        uint256 id;
        address author;
        string title;
        string content;
        uint64 createdAt;
        uint64 updatedAt;
    }

    uint256 public nextNoteId = 1;
    uint256 public totalActiveNotes;

    mapping(uint256 noteId => Note note) private _notes;
    mapping(address author => uint256[] noteIds) private _authorNoteIds;

    // 保存“数组下标 + 1”。0 同时表示不存在，删除时可 O(1) 定位。
    mapping(uint256 noteId => uint256 indexPlusOne) private _noteIndexPlusOne;

    event NoteCreated(
        uint256 indexed noteId,
        address indexed author,
        uint64 createdAt
    );
    event NoteUpdated(
        uint256 indexed noteId,
        address indexed author,
        uint64 updatedAt
    );
    event NoteDeleted(uint256 indexed noteId, address indexed author);

    error EmptyTitle();
    error TitleTooLong(uint256 actual, uint256 maximum);
    error ContentTooLong(uint256 actual, uint256 maximum);
    error NoteNotFound(uint256 noteId);
    error NotNoteAuthor(uint256 noteId, address caller);
    error InvalidPageSize(uint256 requested, uint256 maximum);
    error DirectEthNotAccepted();

    /// @notice 创建一条属于 msg.sender 的新笔记。
    /// @return noteId 全局唯一、永不复用的笔记 ID。
    function createNote(
        string calldata title,
        string calldata content
    ) external returns (uint256 noteId) {
        _validateNote(title, content);

        noteId = nextNoteId;
        nextNoteId = noteId + 1;

        uint64 timestamp = uint64(block.timestamp);
        _notes[noteId] = Note({
            id: noteId,
            author: msg.sender,
            title: title,
            content: content,
            createdAt: timestamp,
            updatedAt: timestamp
        });

        _authorNoteIds[msg.sender].push(noteId);
        _noteIndexPlusOne[noteId] = _authorNoteIds[msg.sender].length;
        totalActiveNotes += 1;

        emit NoteCreated(noteId, msg.sender, timestamp);
    }

    /// @notice 修改自己的笔记。作者和创建时间保持不变。
    function updateNote(
        uint256 noteId,
        string calldata title,
        string calldata content
    ) external {
        Note storage note = _requireOwnedNote(noteId);
        _validateNote(title, content);

        note.title = title;
        note.content = content;
        note.updatedAt = uint64(block.timestamp);

        emit NoteUpdated(noteId, msg.sender, note.updatedAt);
    }

    /// @notice 删除自己的笔记。
    /// @dev 使用 swap-and-pop 从作者数组中 O(1) 删除，因此分页顺序可能改变。
    function deleteNote(uint256 noteId) external {
        Note storage note = _requireOwnedNote(noteId);
        address author = note.author;

        uint256[] storage ids = _authorNoteIds[author];
        uint256 index = _noteIndexPlusOne[noteId] - 1;
        uint256 lastIndex = ids.length - 1;

        if (index != lastIndex) {
            uint256 movedNoteId = ids[lastIndex];
            ids[index] = movedNoteId;
            _noteIndexPlusOne[movedNoteId] = index + 1;
        }

        ids.pop();
        delete _noteIndexPlusOne[noteId];
        delete _notes[noteId];
        totalActiveNotes -= 1;

        emit NoteDeleted(noteId, author);
    }

    /// @notice 按 ID 查询单条仍然存在的笔记。
    function getNote(uint256 noteId) external view returns (Note memory note) {
        note = _notes[noteId];
        if (note.id == 0) revert NoteNotFound(noteId);
    }

    /// @notice 查询某个作者当前未删除的笔记数量。
    function noteCount(address author) external view returns (uint256) {
        return _authorNoteIds[author].length;
    }

    /// @notice 分页查询指定作者当前未删除的笔记。
    /// @param offset 从 0 开始的偏移量。
    /// @param limit 每页数量，必须在 1 到 MAX_PAGE_SIZE 之间。
    /// @dev 删除会改变数组顺序，前端应按 createdAt/id 自行排序展示。
    function getNotes(
        address author,
        uint256 offset,
        uint256 limit
    ) external view returns (Note[] memory notes) {
        if (limit == 0 || limit > MAX_PAGE_SIZE) {
            revert InvalidPageSize(limit, MAX_PAGE_SIZE);
        }

        uint256[] storage ids = _authorNoteIds[author];
        uint256 total = ids.length;
        if (offset >= total) return new Note[](0);

        // 先计算剩余量，避免 offset + limit 的理论溢出。
        uint256 remaining = total - offset;
        uint256 length = limit < remaining ? limit : remaining;
        notes = new Note[](length);

        for (uint256 i; i < length; ++i) {
            notes[i] = _notes[ids[offset + i]];
        }
    }

    function _requireOwnedNote(
        uint256 noteId
    ) private view returns (Note storage note) {
        note = _notes[noteId];
        if (note.id == 0) revert NoteNotFound(noteId);
        if (note.author != msg.sender) {
            revert NotNoteAuthor(noteId, msg.sender);
        }
    }

    function _validateNote(
        string calldata title,
        string calldata content
    ) private pure {
        bytes calldata titleBytes = bytes(title);
        uint256 titleLength = titleBytes.length;
        if (titleLength == 0) revert EmptyTitle();
        if (titleLength > MAX_TITLE_BYTES) {
            revert TitleTooLong(titleLength, MAX_TITLE_BYTES);
        }

        // 标题长度已限制为 128 bytes，因此该空白检查的 gas 有明确上限。
        bool onlyAsciiWhitespace = true;
        for (uint256 i; i < titleLength; ++i) {
            bytes1 character = titleBytes[i];
            if (
                character != 0x20 &&
                character != 0x09 &&
                character != 0x0a &&
                character != 0x0d
            ) {
                onlyAsciiWhitespace = false;
                break;
            }
        }
        if (onlyAsciiWhitespace) revert EmptyTitle();

        uint256 contentLength = bytes(content).length;
        if (contentLength > MAX_CONTENT_BYTES) {
            revert ContentTooLong(contentLength, MAX_CONTENT_BYTES);
        }
    }

    receive() external payable {
        revert DirectEthNotAccepted();
    }

    fallback() external payable {
        revert DirectEthNotAccepted();
    }
}
