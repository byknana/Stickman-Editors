'use strict';
// Reusable animation engine entry point.
module.exports = {
  math: require('./core/math'),
  draw: require('./core/draw'),
  film: require('./core/film'),
  timeline: require('./core/timeline'),
  rig: require('./rig/stickman'),
  motion: require('./rig/motion'),
  street: require('./props/street'),
  home: require('./props/home'),
};
