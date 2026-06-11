package todo

import (
	"time"
	"github.com/google/uuid"
)

type TodoService struct {
	repo *TodoRepository
}

func NewTodoService(repo *TodoRepository) *TodoService {
	return &TodoService{repo: repo}
}

// parseDay turns an ISO date string ("2006-01-02" or RFC3339) into a *time.Time.
// An empty string means "no due date" and yields nil.
func parseDay(s string) (*time.Time, error) {
	if s == "" {
		return nil, nil
	}
	if t, err := time.Parse("2006-01-02", s); err == nil {
		return &t, nil
	}
	t, err := time.Parse(time.RFC3339, s)
	if err != nil {
		return nil, err
	}
	return &t, nil
}

func (s *TodoService) Create(title, status, description, dueDate string) (*Todo, error) {
	due, err := parseDay(dueDate)
	if err != nil {
		return nil, err
	}
	todo := &Todo{
		Title:       title,
		Status:      status,
		Description: description,
		DueDate:     due,
	}
	if err := s.repo.Create(todo); err != nil {
		return nil, err
	}
	return todo, nil
}

func (s *TodoService) GetAll() ([]Todo, error) {
	return s.repo.GetAll()
}

func (s *TodoService) UpdateStatus(id uint, status string) (*Todo, error) {
	if err := s.repo.UpdateStatus(id, status); err != nil {
		return nil, err
	}
	return s.repo.GetByID(id)
}

func (s *TodoService) UpdateDescription(id uint, description string) (*Todo, error) {
	if err := s.repo.UpdateDescription(id, description); err != nil {
		return nil, err
	}
	return s.repo.GetByID(id)
}

// UpdateDueDate moves a card to another day. An empty dueDate clears it.
func (s *TodoService) UpdateDueDate(id uint, dueDate string) (*Todo, error) {
	due, err := parseDay(dueDate)
	if err != nil {
		return nil, err
	}
	if err := s.repo.UpdateDueDate(id, due); err != nil {
		return nil, err
	}
	return s.repo.GetByID(id)
}

func (s *TodoService) Delete(id uint) error {
	return s.repo.Delete(id)
}

// DeleteSeries removes every todo sharing the given SeriesID (a whole
// recurring series).
func (s *TodoService) DeleteSeries(seriesID string) error {
	return s.repo.DeleteBySeriesID(seriesID)
}

func (s *TodoService) Search(keyword string) ([]Todo, error) {
	return s.repo.Search(keyword)
}


func (s *TodoService) CreateRecurringTodo(title, status, description string, endday time.Time, intervals int) ([]Todo, error) {
	seriesID := uuid.New().String()
	if intervals <= 0 {
		intervals = 1 // default to daily if intervals is not positive
	}
	now := time.Now()
	y, m, d := now.Date()
	trun := time.Date(y, m, d, 0, 0, 0, 0, now.Location()) // truncate to the start of today

	var todos []Todo
	for day := trun; day.Before(endday) || day.Equal(endday); day = day.AddDate(0, 0, intervals) {
		d := day // create a new variable to avoid referencing the loop variable
		todo := Todo{
			Title:       title,
			Status:      status,
			Description: description,
			DueDate:     &d,
			SeriesID:    seriesID,
		}
		todos = append(todos, todo)
	}
	if err := s.repo.CreateRecurringTodo(todos); err != nil {
		return nil, err
	}
	return todos, nil
}


func (s *TodoService) DeleteRecurringTodo(seriesID string) error {
	return s.repo.DeleteBySeriesID(seriesID)
}