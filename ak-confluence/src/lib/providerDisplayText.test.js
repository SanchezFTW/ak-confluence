import test from 'node:test'
import assert from 'node:assert/strict'
import {replaceCounselorWithProvider} from './providerDisplayText.js'

test('provider wording replaces counselor terms while preserving capitalization', () => {
  assert.equal(replaceCounselorWithProvider('Find Your Counselor'), 'Find Your Provider')
  assert.equal(replaceCounselorWithProvider('Find your counselor'), 'Find your provider')
  assert.equal(replaceCounselorWithProvider('COUNSELORS'), 'PROVIDERS')
})
