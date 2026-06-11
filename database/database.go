package database

import (
	"github.com/glebarez/sqlite"
	"gorm.io/gorm"

	"to-do/todo"
)

// New opens the SQLite database and runs the schema migration.
func New(path string) (*gorm.DB, error) {
	db, err := gorm.Open(sqlite.Open(path), &gorm.Config{})
	if err != nil {
		return nil, err
	}
	if err := db.AutoMigrate(&todo.Todo{}); err != nil {
		return nil, err
	}
	return db, nil
}
