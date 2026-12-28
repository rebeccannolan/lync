/** Every test of friends.test.ts again, through the live database driver and the live email code. */
process.env.FRIENDS_TEST_LIVE = '1'
require('./friends.test')
