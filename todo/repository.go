package todo

import (
	"strings"
	"time"

	"gorm.io/gorm"
)

type TodoRepository struct {
	db *gorm.DB
}

func NewTodoRepository(db *gorm.DB) *TodoRepository {
	return &TodoRepository{db: db}
}

func (r *TodoRepository) Create(todo *Todo) error {
	return r.db.Create(todo).Error
}

func (r *TodoRepository) GetAll() ([]Todo, error) {
	var todos []Todo
	err := r.db.Find(&todos).Error
	return todos, err
}

func (r *TodoRepository) GetByID(id uint) (*Todo, error) {
	var todo Todo
	err := r.db.First(&todo, id).Error
	if err != nil {
		return nil, err
	}
	return &todo, nil
}

func (r *TodoRepository) UpdateStatus(id uint, status string) error {
	return r.db.Model(&Todo{}).Where("id = ?", id).Updates(map[string]interface{}{"status": status, "updated_at": gorm.Expr("CURRENT_TIMESTAMP")}).Error
}

func (r *TodoRepository) UpdateDescription(id uint, description string) error {
	return r.db.Model(&Todo{}).Where("id = ?", id).Updates(map[string]interface{}{"description": description, "updated_at": gorm.Expr("CURRENT_TIMESTAMP")}).Error
}

// UpdateDueDate sets (or clears, when due is nil) the day a card belongs to.
func (r *TodoRepository) UpdateDueDate(id uint, due *time.Time) error {
	return r.db.Model(&Todo{}).Where("id = ?", id).Updates(map[string]interface{}{"due_date": due, "updated_at": gorm.Expr("CURRENT_TIMESTAMP")}).Error
}

func (r *TodoRepository) Delete(id uint) error {
	result := r.db.Delete(&Todo{}, id)
	if result.Error != nil {
		return result.Error
	}
	if result.RowsAffected == 0 {
		return gorm.ErrRecordNotFound
	}
	return nil
}


// Search finds all todos whose title or description contains the keyword (case-insensitive).
func (r *TodoRepository) Search(keyword string) ([]Todo, error) {
	var todos []Todo
	kw := "%" + strings.ToLower(keyword) + "%"
	err := r.db.Where("LOWER(title) LIKE ? OR LOWER(description) LIKE ?", kw, kw).Find(&todos).Error
	return todos, err
}


func (r *TodoRepository) CreateRecurringTodo(todos []Todo) error {
	return r.db.Create(&todos).Error
}


func (r *TodoRepository) DeleteBySeriesID(seriesID string) error {
	if seriesID == "" {
		return gorm.ErrRecordNotFound
	}
	result := r.db.Where("series_id = ?", seriesID).Delete(&Todo{})
	if result.Error != nil{
		return result.Error
	}
	if result.RowsAffected == 0 {
		return gorm.ErrRecordNotFound
	}
	return nil
}