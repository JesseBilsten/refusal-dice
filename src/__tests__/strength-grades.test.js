/**
 * Strength grades (components/Odds/grades.js) scale with the table: an even
 * share of the pencil is 1 ÷ players, and the grades are fractions of it.
 */
const { STRENGTH_GRADES, gradesFor, strengthGrade } = require('../components/Odds/grades')

const maxes = (players) => gradesFor(players).map((g) => g.max)

test('at 3 players the grades are 15%, 25% and an even third, as before', () => {
  expect(STRENGTH_GRADES.map((g) => g.max)).toEqual([0.15, 0.25, 1 / 3, Infinity])
  expect(maxes(3)).toEqual(STRENGTH_GRADES.map((g) => g.max))
  expect(strengthGrade(0.15).label).toBe('Strong')
  expect(strengthGrade(0.151).label).toBe('Good')
  expect(strengthGrade(0.25).label).toBe('Good')
  expect(strengthGrade(1 / 3).label).toBe('Fair')
  expect(strengthGrade(0.34).label).toBe('Weak')
})

test('Fair ends at an even share at every table size', () => {
  for (let players = 2; players <= 8; players++) {
    const grades = gradesFor(players)
    expect(grades.map((g) => g.label)).toEqual(['Strong', 'Good', 'Fair', 'Weak'])
    expect(grades[2].max).toBeCloseTo(1 / players)
    expect(grades[0].max).toBeLessThan(grades[1].max)
  }
})

test('the same chance of the pencil grades lower at a bigger table', () => {
  // 20% of the pencil: Good at 3 players (under 25%), Strong at 2 (under 22.5%), Weak at 6 (over 16.7%)
  expect(strengthGrade(0.2, 3).label).toBe('Good')
  expect(strengthGrade(0.2, 2).label).toBe('Strong')
  expect(strengthGrade(0.2, 6).label).toBe('Weak')
})
