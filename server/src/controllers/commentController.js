const Comment = require('../models/Comment');
const Bug = require('../models/Bug');
const Project = require('../models/Project');

const canAccessBug = async (bug, user) => {
  if (user.role?.toLowerCase() === 'admin') return true;
  const project = await Project.findById(bug.project);
  if (!project) return false;
  if (project.owner && project.owner.equals(user._id)) return true;
  return (project.members || []).some((m) => m.equals(user._id));
};

const createComment = async (req, res) => {
  const { bugId } = req.params;
  const { content } = req.body;

  const bug = await Bug.findById(bugId);
  if (!bug) {
    return res.status(404).json({ message: 'Bug not found' });
  }
  if (!(await canAccessBug(bug, req.user))) {
    return res.status(403).json({ message: 'Access denied' });
  }

  const comment = await Comment.create({
    bug: bug._id,
    author: req.user._id,
    content,
  });

  const populated = await comment.populate('author', 'name email role');
  res.status(201).json(populated);
};

const getComments = async (req, res) => {
  const { bugId } = req.params;
  const bug = await Bug.findById(bugId);
  if (!bug) {
    return res.status(404).json({ message: 'Bug not found' });
  }
  if (!(await canAccessBug(bug, req.user))) {
    return res.status(403).json({ message: 'Access denied' });
  }

  const comments = await Comment.find({ bug: bug._id })
    .populate('author', 'name email role')
    .sort({ createdAt: 1 });
  res.json(comments);
};

const deleteComment = async (req, res) => {
  const comment = await Comment.findById(req.params.id);
  if (!comment) {
    return res.status(404).json({ message: 'Comment not found' });
  }

  const isAuthor = comment.author.equals(req.user._id);
  if (req.user.role?.toLowerCase() !== 'admin' && !isAuthor) {
    return res.status(403).json({ message: 'Only author or admin can delete comment' });
  }

  await comment.deleteOne();
  res.json({ message: 'Comment deleted' });
};

module.exports = {
  createComment,
  getComments,
  deleteComment,
};