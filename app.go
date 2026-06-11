package main

import (
	"context"
	"fmt"
	"os"
	"time"

	"to-do/todo"

	"github.com/wailsapp/wails/v2/pkg/runtime"
)

// App struct
type App struct {
	ctx         context.Context
	todoService *todo.TodoService
}

// NewApp creates a new App application struct
func NewApp(todoService *todo.TodoService) *App {
	return &App{todoService: todoService}
}

// CreateTodo is the controller method exposed to the frontend.
// It forwards the request down to the service layer.
func (a *App) CreateTodo(title, status, description, dueDate string) (*todo.Todo, error) {
	return a.todoService.Create(title, status, description, dueDate)
}

// GetTodos returns all todos.
func (a *App) GetTodos() ([]todo.Todo, error) {
	return a.todoService.GetAll()
}

// UpdateTodoStatus changes a todo's status (used for drag-between-columns).
func (a *App) UpdateTodoStatus(id uint, status string) (*todo.Todo, error) {
	return a.todoService.UpdateStatus(id, status)
}

// UpdateTodoDescription changes a todo's description.
func (a *App) UpdateTodoDescription(id uint, description string) (*todo.Todo, error) {
	return a.todoService.UpdateDescription(id, description)
}

// UpdateTodoDueDate moves a todo to another day (used for drag-between-days).
// An empty dueDate string clears the due date.
func (a *App) UpdateTodoDueDate(id uint, dueDate string) (*todo.Todo, error) {
	return a.todoService.UpdateDueDate(id, dueDate)
}

// DeleteTodo removes a todo by id.
func (a *App) DeleteTodo(id uint) error {
	return a.todoService.Delete(id)
}

// DeleteTodoSeries removes every todo in a recurring series.
func (a *App) DeleteTodoSeries(seriesID string) error {
	return a.todoService.DeleteSeries(seriesID)
}

// SearchTodos returns todos whose title or description contains the keyword.
func (a *App) SearchTodos(keyword string) ([]todo.Todo, error) {
	return a.todoService.Search(keyword)
}

// CreateRecurringTodo generates one todo per day from today until endDate
// (inclusive), spaced `intervals` days apart, all sharing one SeriesID.
// endDate is an ISO date string ("2006-01-02").
func (a *App) CreateRecurringTodo(title, status, description, endDate string, intervals int) ([]todo.Todo, error) {
	end, err := time.Parse("2006-01-02", endDate)
	if err != nil {
		return nil, fmt.Errorf("invalid end date %q: %w", endDate, err)
	}
	return a.todoService.CreateRecurringTodo(title, status, description, end, intervals)
}

// startup is called when the app starts. The context is saved
// so we can call the runtime methods
func (a *App) startup(ctx context.Context) {
	a.ctx = ctx
}

// Greet returns a greeting for the given name
func (a *App) Greet(name string) string {
	return fmt.Sprintf("Hello %s, It's show time!", name)
}


//Save file
func (a *App) ExportToFile(content, defaultName string)  error {
	path, err := runtime.SaveFileDialog(a.ctx, runtime.SaveDialogOptions{
		DefaultFilename: defaultName,
	})
	if err != nil {
		return err
	}
	if path == "" {
		return nil // user cancelled
	}

	return os.WriteFile(path, []byte(content), 0644)
}